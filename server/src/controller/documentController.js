import Document from '../models/Document.js';
import Project from '../models/Project.js';
import { notifyUsers } from '../utils/notifications.js';
import { getProjectTeamIds } from '../utils/notifHelpers.js';
import { buildProjectMembershipQuery } from '../middleware/projectAccessMiddleware.js';

export const uploadDocument = async (req, res) => {
  try {
    const { name, type, sizeBytes, fileUrl, projectId } = req.body;
    const uploaderId = req.user._id;

    if (!projectId) {
      return res.status(400).json({ message: 'projectId is required' });
    }

    const project = await Project.findOne({
      _id: projectId,
      ...(req.user.role === "admin" ? {} : await buildProjectMembershipQuery(req.user)),
    });
    if (!project) {
      return res.status(403).json({ message: 'Forbidden: You are not a member of this project' });
    }

    const doc = new Document({
      uploaderId,
      projectId,
      name,
      type,
      sizeBytes,
      fileUrl,
      status: 'pending',
    });

    await doc.save();

    const recipients = await getProjectTeamIds(projectId, uploaderId);
    if (recipients.length > 0) {
      await notifyUsers(
        recipients,
        "New Document",
        `[${project?.title || 'Project'}] File "${name}" was uploaded by ${req.user.name}.`,
        "info",
        { projectId, event: "DOCUMENT_UPLOAD" }
      );
    }

    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ message: 'Failed to upload document', error: error.message });
  }
};

export const getDocuments = async (req, res) => {
  try {
    const filters = {};
    if (req.query.projectId) {
      filters.projectId = req.query.projectId;
    }

    if (req.user.role !== "admin") {
      const projects = await Project.find(await buildProjectMembershipQuery(req.user)).select("_id").lean();
      const projectIds = projects.map((project) => project._id);
      if (req.query.projectId && !projectIds.some((id) => String(id) === String(req.query.projectId))) {
        return res.status(403).json({ message: 'Forbidden: You are not a member of this project' });
      }
      filters.projectId = req.query.projectId
        ? req.query.projectId
        : { $in: projectIds };
    }

    const docs = await Document.find(filters)
      .populate('uploaderId', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.status(200).json(docs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch documents', error: error.message });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (req.user.role !== "admin") {
      const project = await Project.findOne({
        _id: doc.projectId,
        ...(await buildProjectMembershipQuery(req.user)),
      });
      if (!project && String(doc.uploaderId) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Forbidden: You cannot delete this document' });
      }
    }
    await doc.deleteOne();
    res.status(200).json({ message: 'Document deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete document', error: error.message });
  }
};

/**
 * PATCH /api/documents/:id/approve
 * Client role only (or admin). Sets status=approved.
 */
export const approveDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    if (doc.status !== 'pending') {
      return res.status(400).json({ message: `Document is already ${doc.status}` });
    }

    doc.status = 'approved';
    doc.approvedBy = req.user._id;
    doc.approvedAt = new Date();
    doc.rejectionReason = null;
    await doc.save();

    // Notify uploader
    if (doc.uploaderId && String(doc.uploaderId) !== String(req.user._id)) {
      const project = await Project.findById(doc.projectId).select('title').lean();
      await notifyUsers(
        [doc.uploaderId],
        "Document Approved",
        `[${project?.title || 'Project'}] Your document "${doc.name}" has been approved by ${req.user.name}.`,
        "success",
        { projectId: doc.projectId, event: "DOCUMENT_APPROVED" }
      );
    }

    res.status(200).json({ message: 'Document approved', document: doc });
  } catch (error) {
    res.status(500).json({ message: 'Failed to approve document', error: error.message });
  }
};

/**
 * PATCH /api/documents/:id/reject
 * Client role only (or admin). Sets status=rejected with reason.
 */
export const rejectDocument = async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({ message: 'rejectionReason is required' });
    }

    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    if (doc.status !== 'pending') {
      return res.status(400).json({ message: `Document is already ${doc.status}` });
    }

    doc.status = 'rejected';
    doc.rejectionReason = rejectionReason.trim();
    doc.approvedBy = req.user._id;
    doc.approvedAt = new Date();
    await doc.save();

    // Notify uploader
    if (doc.uploaderId && String(doc.uploaderId) !== String(req.user._id)) {
      const project = await Project.findById(doc.projectId).select('title').lean();
      await notifyUsers(
        [doc.uploaderId],
        "Document Rejected",
        `[${project?.title || 'Project'}] Your document "${doc.name}" was rejected. Reason: ${rejectionReason}`,
        "error",
        { projectId: doc.projectId, event: "DOCUMENT_REJECTED" }
      );
    }

    res.status(200).json({ message: 'Document rejected', document: doc });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reject document', error: error.message });
  }
};
