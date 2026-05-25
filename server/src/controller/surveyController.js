import SiteSurvey from "../models/SiteSurvey.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";
import { advanceLifecycle, rejectPhase } from "../utils/lifecycleHelper.js";

// ─── Role-based helpers ────────────────────────────────────────────────────────
// Create/update survey: project_manager, engineer, admin
// Approve: admin, engineer
// View: all stakeholders (read-only for client, contractor)

const CAN_CREATE = ["admin", "project_manager", "engineer"];
const CAN_APPROVE = ["admin", "engineer"];

const isStakeholder = (project, userId) => {
  const id = userId.toString();
  return (
    project.user?.toString() === id ||
    project.projectManager?.toString() === id ||
    project.clients?.some((c) => c?.toString() === id) ||
    project.engineers?.some((e) => e?.toString() === id) ||
    project.assignedContractors?.some((c) => c?.toString() === id)
  );
};

// ─── POST /api/surveys —— Create survey (with optional report upload) ─────────
export const createSurvey = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_CREATE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only engineers, project managers, or admins can create surveys.",
      });
    }

    const {
      projectId,
      assignedEngineer,
      siteDimensions,
      soilType,
      slopeType,
      roadWidth,
      waterAvailability,
      electricityAvailability,
      surveyNotes,
    } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    const surveyData = {
      projectId,
      submittedBy: userId,
      assignedEngineer: assignedEngineer || null,
      siteDimensions: siteDimensions
        ? typeof siteDimensions === "string"
          ? JSON.parse(siteDimensions)
          : siteDimensions
        : undefined,
      soilType,
      slopeType,
      roadWidth: roadWidth ? Number(roadWidth) : undefined,
      waterAvailability: waterAvailability === "true" || waterAvailability === true,
      electricityAvailability: electricityAvailability === "true" || electricityAvailability === true,
      surveyNotes,
    };

    if (req.file) {
      surveyData.surveyReportUrl = `/uploads/${req.file.filename}`;
      surveyData.surveyReportName = req.file.originalname;
    }

    // Upsert — one survey per project
    let survey = await SiteSurvey.findOne({ projectId });
    if (survey) {
      Object.assign(survey, surveyData);
      survey.status = "pending"; // reset on re-submit
    } else {
      survey = new SiteSurvey(surveyData);
    }
    await survey.save();

    // Notify Team
    const recipients = await getProjectTeamIds(projectId, userId);
    await notifyUsers(
      recipients,
      "Site Survey Submitted",
      `A site survey for "${project.title}" has been submitted and is awaiting approval.`,
      "INFO",
      { projectId, event: "SURVEY_SUBMITTED" }
    );

    res.status(201).json({ success: true, data: survey });
  } catch (error) {
    console.error("createSurvey:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/surveys?projectId=X ─────────────────────────────────────────────
export const getSurveys = async (req, res) => {
  try {
    const { projectId } = req.query;
    const userId = req.user._id;
    const role = req.user.role;

    let query = {};
    if (role !== "admin") {
      const allowedProjects = await Project.find({
        $or: [
          { user: userId },
          { clients: userId },
          { projectManager: userId },
          { engineers: userId },
          { assignedContractors: userId }
        ]
      }).select("_id");
      const allowedProjectIds = allowedProjects.map(p => p._id);

      if (projectId) {
        if (!allowedProjectIds.map(id => id.toString()).includes(projectId.toString())) {
          return res.status(403).json({ success: false, message: "Forbidden: Access restricted to project stakeholders." });
        }
        query = { projectId };
      } else {
        query = { projectId: { $in: allowedProjectIds } };
      }
    } else {
      query = projectId ? { projectId } : {};
    }

    const surveys = await SiteSurvey.find(query)
      .populate("submittedBy", "name email role")
      .populate("assignedEngineer", "name email role")
      .populate("approvedBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: surveys });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/surveys/:id —— Update survey data ───────────────────────────────
// Roles: admin, project_manager, assigned engineer
export const updateSurvey = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_CREATE.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const survey = await SiteSurvey.findById(req.params.id);
    if (!survey) return res.status(404).json({ success: false, message: "Survey not found" });

    // Engineer can only update if they are the assigned engineer
    if (role === "engineer" && survey.assignedEngineer?.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: "Forbidden: You are not the assigned engineer for this survey." });
    }

    const updates = { ...req.body };
    if (updates.siteDimensions && typeof updates.siteDimensions === "string") {
      updates.siteDimensions = JSON.parse(updates.siteDimensions);
    }
    if (req.file) {
      updates.surveyReportUrl = `/uploads/${req.file.filename}`;
      updates.surveyReportName = req.file.originalname;
    }

    Object.assign(survey, updates);
    await survey.save();

    res.status(200).json({ success: true, data: survey });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/surveys/:id/approve —— Approve or reject survey ─────────────────
// Roles: admin, engineer
export const approveSurvey = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_APPROVE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins or engineers can approve surveys.",
      });
    }

    const survey = await SiteSurvey.findById(req.params.id);
    if (!survey) return res.status(404).json({ success: false, message: "Survey not found" });

    survey.status = status;
    survey.approvedBy = userId;
    survey.approvedAt = new Date();
    survey.remarks = remarks || "";
    await survey.save();

    if (status === "approved") {
      await advanceLifecycle(survey.projectId, "site_survey");
    } else if (status === "rejected") {
      await rejectPhase(survey.projectId, "site_survey");
    }

      // Notify Team
      const project = await Project.findById(survey.projectId);
      if (project) {
        const recipients = await getProjectTeamIds(project._id, userId);
        await notifyUsers(
          recipients,
          status === "approved" ? "Site Survey Approved ✅" : "Site Survey Rejected ❌",
          `Site survey for "${project.title}" has been ${status}.${remarks ? ` Remarks: ${remarks}` : ""}`,
          status === "approved" ? "SUCCESS" : "WARNING",
          { projectId: project._id, event: "SURVEY_REVIEWED" }
        );
      }

    res.status(200).json({ success: true, data: survey });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/surveys/:id ──────────────────────────────────────────────────
export const deleteSurvey = async (req, res) => {
  try {
    const role = req.user.role;
    if (!["admin", "project_manager"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    await SiteSurvey.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Survey deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
