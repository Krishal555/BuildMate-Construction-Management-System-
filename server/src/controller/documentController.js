import Document from '../models/Document.js';

export const uploadDocument = async (req, res) => {
  try {
    // Basic mock implementation for file upload. In production: use Multer to S3/Disk
    // For now we persist the record logic.
    const { name, type, sizeBytes, fileUrl, projectId } = req.body;
    const uploaderId = req.user ? req.user._id : '64dcee2f2b3e4f6b8b0e8b2f';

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

    // Notify Project Team about new document
    try {
      const Project = (await import('../models/Project.js')).default;
      const project = await Project.findById(projectId);
      if (project) {
        const recipients = [
          project.user,
          ...(project.clients || []),
          project.projectManager,
          ...(project.engineers || [])
        ].filter(id => id && id.toString() !== uploaderId.toString());

        const notifyUsers = (await import('../utils/notifications.js')).notifyUsers;
        await notifyUsers(
          recipients,
          "New Project Document",
          `A new file "${name}" has been uploaded to "${project.title}" by ${req.user?.[ 'name' ] || 'a team member'}.`,
          "info",
          { projectId: project._id, event: "DOCUMENT_UPLOAD" }
        );
      }
    } catch (e) {
      console.error("Doc notify failed:", e);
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
