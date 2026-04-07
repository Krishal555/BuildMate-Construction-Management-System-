import CostEstimate from "../models/CostEstimate.js";

export const getCostEstimate = async (req, res) => {
  try {
    const cost = await CostEstimate.findOne({ projectId: req.params.projectId });
    if (!cost) return res.status(404).json({ success: false, message: "Cost estimate not found" });
    res.status(200).json({ success: true, data: cost });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const upsertCostEstimate = async (req, res) => {
  try {
    const cost = await CostEstimate.findOneAndUpdate(
      { projectId: req.params.projectId }, 
      req.body, 
      { new: true, upsert: true, runValidators: true }
    );
    res.status(200).json({ success: true, data: cost });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
