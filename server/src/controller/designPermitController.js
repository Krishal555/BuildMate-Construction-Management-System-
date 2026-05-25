import DesignPermit from "../models/DesignPermit.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";
import { advanceLifecycle, rejectPhase } from "../utils/lifecycleHelper.js";

// ─── Role-based rules ──────────────────────────────────────────────────────────
// Upload plans / create permit: admin, project_manager, engineer
// Submit for approval: admin, project_manager, engineer
// Approve / generate permit number: admin ONLY
// View: all stakeholders

const CAN_UPLOAD = ["admin", "project_manager", "engineer"];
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

// ─── POST /api/design-permits —— Create permit record (no files yet) ──────────
export const createPermit = async (req, res) => {
  try {
    const { projectId, remarks } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden: Insufficient permissions." });
    }

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    // One permit per project
    let permit = await DesignPermit.findOne({ projectId });
    if (permit) {
      // Already exists — return existing
      return res.status(200).json({ success: true, data: permit, message: "Permit already exists for this project." });
    }

    permit = await DesignPermit.create({
      projectId,
      submittedBy: userId,
      remarks,
    });

    res.status(201).json({ success: true, data: permit });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── POST /api/design-permits/:id/upload-plan —— Upload one plan ─────────────
// Roles: admin, engineer, project_manager
export const uploadPlan = async (req, res) => {
  try {
    const { planType, version } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden: Insufficient permissions." });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: "A plan file is required." });
    }

    const permit = await DesignPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ success: false, message: "Design permit not found" });

    const fileUrl = `/uploads/${req.file.filename}`;
    const fileName = req.file.originalname;

    // Replace existing plan of same type, or add new
    const existingIdx = permit.plans.findIndex((p) => p.planType === planType);
    if (existingIdx >= 0) {
      permit.plans[existingIdx].fileUrl = fileUrl;
      permit.plans[existingIdx].fileName = fileName;
      permit.plans[existingIdx].version = version || "1.0";
      permit.plans[existingIdx].uploadedBy = userId;
      permit.plans[existingIdx].uploadedAt = new Date();
    } else {
      permit.plans.push({ planType, fileUrl, fileName, version: version || "1.0", uploadedBy: userId });
    }

    // If status was rejected or approved, move back to draft on new upload
    if (["rejected"].includes(permit.permitStatus)) {
      permit.permitStatus = "draft";
    }
    await permit.save();

    res.status(200).json({ success: true, data: permit });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/design-permits?projectId=X ──────────────────────────────────────
export const getPermits = async (req, res) => {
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

    const permits = await DesignPermit.find(query)
      .populate("submittedBy", "name email role")
      .populate("approvedBy", "name email role")
      .populate("plans.uploadedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: permits });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/design-permits/:id/submit —— Submit for admin review ────────────
// Roles: admin, project_manager, engineer
export const submitPermit = async (req, res) => {
  try {
    const role = req.user.role;
    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const permit = await DesignPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ success: false, message: "Permit not found" });

    if (permit.plans.length === 0) {
      return res.status(400).json({ success: false, message: "At least one plan must be uploaded before submission." });
    }

    permit.permitStatus = "submitted";
    permit.submittedAt = new Date();
    await permit.save();

    // Notify Team
    const project = await Project.findById(permit.projectId);
    const recipients = await getProjectTeamIds(project?._id, req.user._id);
    if (recipients.length > 0 && project) {
      await notifyUsers(
        recipients,
        "Design & Permit Submitted",
        `Plans for "${project.title}" have been submitted for review.`,
        "INFO",
        { projectId: project._id, event: "DESIGN_PERMIT_SUBMITTED" }
      );
    }

    res.status(200).json({ success: true, data: permit });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/design-permits/:id/review —— Admin: approve / reject ────────────
// Roles: admin ONLY (generates permit number on approval)
export const reviewPermit = async (req, res) => {
  try {
    const { permitStatus, remarks, rejectionReason } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_APPROVE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins can approve design permits and generate permit numbers.",
      });
    }

    const permit = await DesignPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ success: false, message: "Permit not found" });

    permit.permitStatus = permitStatus;
    permit.approvedBy = userId;
    permit.approvedAt = new Date();
    permit.remarks = remarks || "";
    if (rejectionReason) permit.rejectionReason = rejectionReason;

    // Auto-generate permit number on first approval
    if (permitStatus === "approved" && !permit.permitNumber) {
      const year = new Date().getFullYear();
      const count = await DesignPermit.countDocuments({ permitStatus: "approved" });
      permit.permitNumber = `BM-PERMIT-${year}-${String(count + 1).padStart(4, "0")}`;
    }
    await permit.save();

    if (permitStatus === "approved") {
      await advanceLifecycle(permit.projectId, "design_permit");
    } else if (permitStatus === "rejected") {
      await rejectPhase(permit.projectId, "design_permit");
    }

      // Notify Team
      const project = await Project.findById(permit.projectId);
      if (project) {
        const recipients = await getProjectTeamIds(project._id, userId);
        await notifyUsers(
          recipients,
          permitStatus === "approved"
            ? `Naksa Pass Approved — ${permit.permitNumber} ✅`
            : "Design Permit Rejected ❌",
          permitStatus === "approved"
            ? `Permit number ${permit.permitNumber} has been issued for "${project.title}".`
            : `Design permit for "${project.title}" was rejected. ${rejectionReason || ""}`,
          permitStatus === "approved" ? "SUCCESS" : "WARNING",
          { projectId: project._id, event: "DESIGN_PERMIT_REVIEWED" }
        );
      }

    res.status(200).json({ success: true, data: permit });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/design-permits/:id/plans/:planId ────────────────────────────
export const deletePlan = async (req, res) => {
  try {
    const role = req.user.role;
    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const permit = await DesignPermit.findById(req.params.id);
    if (!permit) return res.status(404).json({ success: false, message: "Permit not found" });

    permit.plans = permit.plans.filter((p) => p._id.toString() !== req.params.planId);
    await permit.save();
    res.status(200).json({ success: true, data: permit });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
