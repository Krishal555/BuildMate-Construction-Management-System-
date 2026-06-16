import ProjectEstimate from '../models/ProjectEstimate.js';
import Project from '../models/Project.js';
import { buildProjectMembershipQuery } from '../middleware/projectAccessMiddleware.js';

const verifyEstimateProjectAccess = async (req, projectId) => {
  if (!projectId || req.user.role === "admin") return true;
  const project = await Project.findOne({
    _id: projectId,
    ...(await buildProjectMembershipQuery(req.user)),
  }).select("_id").lean();
  return Boolean(project);
};

export const saveEstimate = async (req, res) => {
  try {
    const { projectId, title, inputs, areas, costs, costPerSqFt, boqSnapshot, timelineSnapshot } = req.body;

    if (!req.user) return res.status(401).json({ success: false, message: "Not authorized" });
    const userId = req.user._id;
    if (!(await verifyEstimateProjectAccess(req, projectId))) {
      return res.status(403).json({ success: false, message: "Forbidden: You are not a member of this project" });
    }

    const estimate = new ProjectEstimate({
      userId,
      projectId,
      title,
      inputs,
      areas,
      costs,
      costPerSqFt,
      boqSnapshot: JSON.stringify(boqSnapshot),
      timelineSnapshot: JSON.stringify(timelineSnapshot)
    });

    await estimate.save();
    res.status(201).json({ success: true, data: estimate });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save estimate', error: error.message });
  }
};

export const getEstimates = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Not authorized" });
    const userId = req.user._id;
    const estimates = await ProjectEstimate.find({ userId }).sort({ createdAt: -1 });

    // Parse the JSON strings back to objects before sending 
    const formatted = estimates.map(e => ({
      ...e.toObject(),
      boqSnapshot: e.boqSnapshot ? JSON.parse(e.boqSnapshot) : null,
      timelineSnapshot: e.timelineSnapshot ? JSON.parse(e.timelineSnapshot) : null
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch estimates', error: error.message });
  }
};

export const deleteEstimate = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: "Not authorized" });
    const { id } = req.params;
    if (projectId && !(await verifyEstimateProjectAccess(req, projectId))) {
      return res.status(403).json({ success: false, message: "Forbidden: You are not a member of this project" });
    }
    await ProjectEstimate.findOneAndDelete({ _id: id, userId: req.user._id });
    res.status(200).json({ success: true, message: "Estimate deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete estimate', error: error.message });
  }
};

export const updateEstimate = async (req, res) => {
  try {
    const { projectId, title, inputs, areas, costs, costPerSqFt, boqSnapshot, timelineSnapshot } = req.body;

    if (!req.user) return res.status(401).json({ success: false, message: "Not authorized" });
    const { id } = req.params;

    const estimate = await ProjectEstimate.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      {
        projectId,
        title,
        inputs,
        areas,
        costs,
        costPerSqFt,
        boqSnapshot: JSON.stringify(boqSnapshot),
        timelineSnapshot: JSON.stringify(timelineSnapshot)
      },
      { new: true }
    );

    if (!estimate) return res.status(404).json({ success: false, message: "Estimate not found" });

    res.status(200).json({ success: true, data: estimate });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update estimate', error: error.message });
  }
};
