import Inspection from "../models/Inspection.js";
import { INSPECTION_STAGES } from "../models/Inspection.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";
import { advanceLifecycle, rejectPhase } from "../utils/lifecycleHelper.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";

// ─── Role-based rules ──────────────────────────────────────────────────────────
// Create inspection + upload images: admin, engineer
// Pass / fail stage: admin ONLY
// View: all stakeholders (read-only for client, contractor)

const CAN_CREATE = ["admin", "engineer"];
const CAN_APPROVE = ["admin"];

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

// ─── POST /api/inspections —— Create inspection with multi-image upload ────────
export const createInspection = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_CREATE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only engineers or admins can create inspection records.",
      });
    }

    const { projectId, stage, report, inspectionDate } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    if (role === "engineer" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    // Enforce sequential inspection: previous stage must be passed first
    const stageIdx = INSPECTION_STAGES.indexOf(stage);
    if (stageIdx > 0) {
      const prevStage = INSPECTION_STAGES[stageIdx - 1];
      const prevInspection = await Inspection.findOne({ projectId, stage: prevStage });
      if (!prevInspection || prevInspection.status !== "passed") {
        return res.status(400).json({
          success: false,
          message: `Cannot create ${stage} inspection: "${prevStage}" inspection must be passed first.`,
        });
      }
    }

    // Collect uploaded image URLs
    const images = req.files?.map((f) => `/uploads/${f.filename}`) || [];

    // Upsert — one record per stage per project
    let inspection = await Inspection.findOne({ projectId, stage });
    if (inspection) {
      inspection.report = report || inspection.report;
      inspection.inspectionDate = inspectionDate ? new Date(inspectionDate) : inspection.inspectionDate;
      inspection.images = images.length > 0 ? [...inspection.images, ...images] : inspection.images;
      inspection.inspectedBy = userId;
      inspection.status = "pending"; // reset if re-submitted
    } else {
      inspection = new Inspection({
        projectId,
        inspectedBy: userId,
        stage,
        report,
        inspectionDate: inspectionDate ? new Date(inspectionDate) : new Date(),
        images,
      });
    }
    await inspection.save();

    // Notify Team
    const teamIds = await getProjectTeamIds(projectId, userId);
    await notifyUsers(
      teamIds,
      `${stage} Inspection Submitted`,
      `${stage} stage inspection for "${project.title}" has been submitted and is awaiting approval.`,
      "info",
      { projectId, event: "INSPECTION_SUBMITTED" }
    );

    res.status(201).json({ success: true, data: inspection });
  } catch (error) {
    console.error("createInspection:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/inspections?projectId=X ────────────────────────────────────────
export const getInspections = async (req, res) => {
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
          return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
        }
        query = { projectId };
      } else {
        query = { projectId: { $in: allowedProjectIds } };
      }
    } else {
      query = projectId ? { projectId } : {};
    }

    const inspections = await Inspection.find(query)
      .populate("inspectedBy", "name email role")
      .populate("approvedBy", "name email role")
      .sort({ stageOrder: 1 });

    res.status(200).json({ success: true, data: inspections });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/inspections/:id —— Update inspection record ─────────────────────
// Roles: admin, engineer
export const updateInspection = async (req, res) => {
  try {
    const role = req.user.role;
    if (!CAN_CREATE.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) return res.status(404).json({ success: false, message: "Inspection not found" });

    const { report, inspectionDate } = req.body;
    if (report) inspection.report = report;
    if (inspectionDate) inspection.inspectionDate = new Date(inspectionDate);

    // Append new images if uploaded
    const newImages = req.files?.map((f) => `/uploads/${f.filename}`) || [];
    if (newImages.length > 0) inspection.images = [...inspection.images, ...newImages];

    await inspection.save();
    res.status(200).json({ success: true, data: inspection });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/inspections/:id/approve —— Pass or fail a stage ─────────────────
// Roles: admin ONLY
export const approveInspection = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_APPROVE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins can pass or fail inspection stages.",
      });
    }

    const inspection = await Inspection.findById(req.params.id);
    if (!inspection) return res.status(404).json({ success: false, message: "Inspection not found" });

    inspection.status = status; // "passed" or "failed"
    inspection.approvedBy = userId;
    inspection.approvedAt = new Date();
    inspection.remarks = remarks || "";
    await inspection.save();

    // If all 4 stages passed — advance lifecycle to completed
    if (status === "passed") {
      const allInspections = await Inspection.find({ projectId: inspection.projectId });
      const allPassed = INSPECTION_STAGES.every((stage) =>
        allInspections.some((i) => i.stage === stage && i.status === "passed")
      );
      if (allPassed) {
        await advanceLifecycle(inspection.projectId, "inspection");
      }
    } else if (status === "failed") {
      await rejectPhase(inspection.projectId, "inspection");
    }

    const project = await Project.findById(inspection.projectId);
    if (project) {
      const recipients = [
        inspection.inspectedBy,
        project.user,
        project.projectManager,
        ...(project.clients || []),
        ...(project.engineers || []),
        ...(project.assignedContractors || []),
      ].filter((id) => id && id.toString() !== userId.toString());
      await notifyUsers(
        recipients,
        status === "passed"
          ? `${inspection.stage} Inspection Passed ✅`
          : `${inspection.stage} Inspection Failed ❌`,
        `${inspection.stage} stage inspection for "${project.title}" has ${status}.${remarks ? ` Remarks: ${remarks}` : ""}`,
        status === "passed" ? "SUCCESS" : "WARNING",
        { projectId: project._id, event: "INSPECTION_REVIEWED" }
      );
    }

    res.status(200).json({ success: true, data: inspection });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/inspections/:id ──────────────────────────────────────────────
export const deleteInspection = async (req, res) => {
  try {
    const role = req.user.role;
    if (!["admin", "engineer"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    await Inspection.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Inspection deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
