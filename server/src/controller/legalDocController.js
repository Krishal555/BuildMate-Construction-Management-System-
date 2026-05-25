import LegalDocument from "../models/LegalDocument.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";
import { advanceLifecycle, rejectPhase } from "../utils/lifecycleHelper.js";

// ─── Role-based helpers ────────────────────────────────────────────────────────
const CAN_SUBMIT = ["admin", "project_manager", "client"];
const CAN_REVIEW = ["admin", "engineer"];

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

// ─── POST /api/legal-docs —— Submit / upload docs ─────────────────────────────
// Roles: admin, project_manager, client
export const submitLegalDocs = async (req, res) => {
  try {
    const { projectId, docType } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_SUBMIT.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only project managers, clients, or admins can submit legal documents.",
      });
    }

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: "A file is required to upload a legal document." });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const fileName = req.file.originalname;

    // Upsert — one LegalDocument record per project
    let legalDoc = await LegalDocument.findOne({ projectId });
    if (legalDoc) {
      const existingIdx = legalDoc.documents.findIndex((d) => d.docType === docType);
      if (existingIdx >= 0) {
        legalDoc.documents[existingIdx].fileUrl = fileUrl;
        legalDoc.documents[existingIdx].fileName = fileName;
        legalDoc.documents[existingIdx].status = "pending";
        legalDoc.documents[existingIdx].uploadedAt = new Date();
      } else {
        legalDoc.documents.push({ docType, fileUrl, fileName, status: "pending" });
      }
      legalDoc.overallStatus = "pending"; // reset if re-submitted
    } else {
      legalDoc = new LegalDocument({
        projectId,
        submittedBy: userId,
        documents: [{ docType, fileUrl, fileName, status: "pending" }],
      });
    }
    await legalDoc.save();

    // Notify Team
    const recipients = await getProjectTeamIds(projectId, userId);
    await notifyUsers(
      recipients,
      "Legal Document Submitted",
      `"${docType}" has been uploaded for "${project.title}". Please review.`,
      "INFO",
      { projectId, event: "LEGAL_DOC_SUBMITTED" }
    );

    res.status(201).json({ success: true, data: legalDoc });
  } catch (error) {
    console.error("submitLegalDocs:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/legal-docs?projectId=X —— Fetch docs for a project ─────────────
// Roles: all authenticated stakeholders
export const getLegalDocs = async (req, res) => {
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

    const docs = await LegalDocument.find(query)
      .populate("submittedBy", "name email role")
      .populate("reviewedBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: docs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/legal-docs/:id/review —— Overall approve/reject ────────────────
// Roles: admin, engineer
export const reviewLegalDocs = async (req, res) => {
  try {
    const { id } = req.params;
    const { overallStatus, remarks } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_REVIEW.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins or engineers can review legal documents.",
      });
    }

    const legalDoc = await LegalDocument.findById(id);
    if (!legalDoc) return res.status(404).json({ success: false, message: "Legal document record not found" });

    legalDoc.overallStatus = overallStatus;
    legalDoc.reviewedBy = userId;
    legalDoc.reviewedAt = new Date();
    legalDoc.remarks = remarks || "";
    await legalDoc.save();

    // Advance or reject lifecycle
    if (overallStatus === "approved") {
      await advanceLifecycle(legalDoc.projectId, "legal_verification");
    } else if (overallStatus === "rejected") {
      await rejectPhase(legalDoc.projectId, "legal_verification");
    }

    // Notify submitter and project team
    // Notify Team
    const project = await Project.findById(legalDoc.projectId);
    if (project) {
      const recipients = await getProjectTeamIds(project._id, userId);
      await notifyUsers(
        recipients,
        overallStatus === "approved" ? "Legal Documents Approved ✅" : "Legal Documents Rejected ❌",
        `Legal documents for "${project.title}" have been ${overallStatus}.${remarks ? ` Remarks: ${remarks}` : ""}`,
        overallStatus === "approved" ? "SUCCESS" : "WARNING",
        { projectId: project._id, event: "LEGAL_DOCS_REVIEWED" }
      );
    }

    res.status(200).json({ success: true, data: legalDoc });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/legal-docs/:id/documents/:docId —— Individual doc review ────────
// Roles: admin, engineer
export const reviewDocumentItem = async (req, res) => {
  try {
    const { id, docId } = req.params;
    const { status, remarks } = req.body;
    const role = req.user.role;

    if (!CAN_REVIEW.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden: Only admins or engineers can review documents." });
    }

    const legalDoc = await LegalDocument.findById(id);
    if (!legalDoc) return res.status(404).json({ success: false, message: "Not found" });

    const item = legalDoc.documents.id(docId);
    if (!item) return res.status(404).json({ success: false, message: "Document item not found" });

    item.status = status;
    item.remarks = remarks;
    await legalDoc.save();

    res.status(200).json({ success: true, data: legalDoc });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/legal-docs/:id ───────────────────────────────────────────────
// Roles: admin, project_manager (owner)
export const deleteLegalDoc = async (req, res) => {
  try {
    const role = req.user.role;
    if (!["admin", "project_manager"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    await LegalDocument.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
