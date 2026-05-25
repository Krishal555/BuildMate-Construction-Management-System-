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
      status: 'pending'
    });
    
    await doc.save();

    // Notify Project Team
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

    const docs = await Document.find(filters).populate('uploaderId', 'name').sort({ createdAt: -1 });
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
