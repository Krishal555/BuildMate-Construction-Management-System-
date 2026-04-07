import { LabourRate, TaskLabour } from "../models/Labour.js";

export const getLabourRates = async (req, res) => {
  try {
    const rates = await LabourRate.find({ isActive: true });
    res.status(200).json({ success: true, count: rates.length, data: rates });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const createLabourRate = async (req, res) => {
  try {
    const rate = await LabourRate.create(req.body);
    res.status(201).json({ success: true, data: rate });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const estimateTaskLabour = async (req, res) => {
  try {
    const { taskId, category, workersNeeded, estimatedDays } = req.body;
    
    const rateDoc = await LabourRate.findOne({ category, isActive: true });
    if (!rateDoc) return res.status(404).json({ success: false, message: "Labour rate not found for category" });
    
    const totalLabourCost = workersNeeded * estimatedDays * rateDoc.ratePerDay;
    
    const taskLabour = await TaskLabour.create({ taskId, category, workersNeeded, estimatedDays, totalLabourCost });
    res.status(201).json({ success: true, data: taskLabour });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
