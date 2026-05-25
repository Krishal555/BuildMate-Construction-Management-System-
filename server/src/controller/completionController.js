import CompletionCertificate from "../models/CompletionCertificate.js";
import Inspection from "../models/Inspection.js";
import { INSPECTION_STAGES } from "../models/Inspection.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";

// ─── Role-based rules ──────────────────────────────────────────────────────────
// Create / upload as-built + photos: admin, engineer
// Engineer sign-off: admin, engineer
// Issue / finalize certificate: admin ONLY
// View / download PDF: all stakeholders

const CAN_UPLOAD = ["admin", "engineer"];
const CAN_ISSUE = ["admin"];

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

// ─── POST /api/completion —— Create completion record (multipart) ─────────────
export const createCompletion = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only engineers or admins can create completion records.",
      });
    }

    const { projectId, notes } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    if (role === "engineer" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    // One completion record per project — upsert
    let cert = await CompletionCertificate.findOne({ projectId });

    const asBuiltFile = req.files?.asBuiltDrawing?.[0];
    const photoFiles = req.files?.finalPhotos || [];

    if (cert) {
      if (asBuiltFile) {
        cert.asBuiltDrawingUrl = `/uploads/${asBuiltFile.filename}`;
        cert.asBuiltDrawingName = asBuiltFile.originalname;
      }
      if (photoFiles.length) {
        const newPhotos = photoFiles.map((f) => ({ url: `/uploads/${f.filename}`, name: f.originalname }));
        cert.finalPhotos = [...cert.finalPhotos, ...newPhotos];
      }
      if (notes) cert.notes = notes;
      cert.completionStatus = "submitted";
    } else {
      const finalPhotos = photoFiles.map((f) => ({ url: `/uploads/${f.filename}`, name: f.originalname }));
      cert = new CompletionCertificate({
        projectId,
        notes,
        completionStatus: "submitted",
        ...(asBuiltFile
          ? { asBuiltDrawingUrl: `/uploads/${asBuiltFile.filename}`, asBuiltDrawingName: asBuiltFile.originalname }
          : {}),
        finalPhotos,
      });
    }

    await cert.save();

    // Notify admin
    const recipients = [project.user, project.projectManager].filter(
      (id) => id && id.toString() !== userId.toString()
    );
    await notifyUsers(
      recipients,
      "Completion Documents Submitted",
      `As-built drawings and final photos for "${project.title}" have been submitted.`,
      "INFO",
      { projectId, event: "COMPLETION_SUBMITTED" }
    );

    res.status(201).json({ success: true, data: cert });
  } catch (error) {
    console.error("createCompletion:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/completion?projectId=X ─────────────────────────────────────────
export const getCompletion = async (req, res) => {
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

    const certs = await CompletionCertificate.find(query)
      .populate("issuedBy", "name email role")
      .populate("engineerSignOffBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: certs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/completion/:id/engineer-signoff —— Engineer sign-off ────────────
// Roles: admin, engineer
export const engineerSignOff = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden: Only engineers or admins can sign off." });
    }

    const cert = await CompletionCertificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: "Completion record not found" });

    cert.engineerSignOff = true;
    cert.engineerSignOffBy = userId;
    cert.engineerSignOffDate = new Date();
    await cert.save();

    res.status(200).json({ success: true, data: cert });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/completion/:id/issue —— Admin: issues the final certificate ─────
// Roles: admin ONLY — validates all inspections passed + engineer sign-off
export const issueCertificate = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_ISSUE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins can issue completion certificates.",
      });
    }

    const cert = await CompletionCertificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: "Completion record not found" });

    // Validate all 4 inspection stages are passed
    const inspections = await Inspection.find({ projectId: cert.projectId });
    const allPassed = INSPECTION_STAGES.every((stage) =>
      inspections.some((i) => i.stage === stage && i.status === "passed")
    );
    if (!allPassed) {
      return res.status(400).json({
        success: false,
        message: "Cannot issue certificate: All 4 inspection stages (Foundation, Plinth, Roof, Final) must be passed.",
      });
    }

    if (!cert.engineerSignOff) {
      return res.status(400).json({
        success: false,
        message: "Cannot issue certificate: Engineer sign-off is required.",
      });
    }

    // Generate unique certificate number: BM-{YEAR}-{zero-padded-seq}
    if (!cert.certificateNumber) {
      const year = new Date().getFullYear();
      const count = await CompletionCertificate.countDocuments({ completionStatus: "issued" });
      cert.certificateNumber = `BM-${year}-${String(count + 1).padStart(5, "0")}`;
    }

    cert.completionStatus = "issued";
    cert.issuedBy = userId;
    cert.issuedAt = new Date();
    await cert.save();

    // Update project status to Completed
    const project = await Project.findByIdAndUpdate(
      cert.projectId,
      { status: "Completed", lifecyclePhase: "completed" },
      { new: true }
    );

    // Notify entire project team
    if (project) {
      const recipients = [
        project.user,
        project.projectManager,
        ...(project.clients || []),
        ...(project.engineers || []),
        ...(project.assignedContractors || []),
      ].filter((id) => id && id.toString() !== userId.toString());
      await notifyUsers(
        recipients,
        `🏗️ Nirman Sampanna — Certificate ${cert.certificateNumber} Issued`,
        `Completion certificate has been issued for "${project.title}". Certificate No: ${cert.certificateNumber}`,
        "SUCCESS",
        { projectId: project._id, event: "COMPLETION_CERTIFICATE_ISSUED" }
      );
    }

    res.status(200).json({ success: true, data: cert });
  } catch (error) {
    console.error("issueCertificate:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/completion/:id/photos/:photoIndex ────────────────────────────
export const deleteCompletionPhoto = async (req, res) => {
  try {
    const role = req.user.role;
    if (!CAN_UPLOAD.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const cert = await CompletionCertificate.findById(req.params.id);
    if (!cert) return res.status(404).json({ success: false, message: "Not found" });

    const idx = parseInt(req.params.photoIndex, 10);
    cert.finalPhotos.splice(idx, 1);
    await cert.save();
    res.status(200).json({ success: true, data: cert });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
