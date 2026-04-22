import Document from '../models/Document.js';
import Project from '../models/Project.js';
import { notifyUsers } from '../utils/notifications.js';
import { getProjectTeamIds } from '../utils/notifHelpers.js';

export const uploadDocument = async (req, res) => {
  try {
    const { name, type, sizeBytes, fileUrl, projectId } = req.body;
    const uploaderId = req.user._id;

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
      const project = await Project.findById(projectId);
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
    const docs = await Document.find(filters).populate('uploaderId', 'name').sort({ createdAt: -1 });
    res.status(200).json(docs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch documents', error: error.message });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    await Document.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Document deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete document', error: error.message });
  }
};
