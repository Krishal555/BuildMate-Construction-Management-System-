import Risk from "../models/Risk.js";

export const getRisks = async (req, res) => {
  try {
    const risks = await Risk.find({ projectId: req.params.projectId });
    res.status(200).json({ success: true, count: risks.length, data: risks });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const createRisk = async (req, res) => {
  try {
    const risk = await Risk.create({ ...req.body, projectId: req.params.projectId });
    res.status(201).json({ success: true, data: risk });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const updateRisk = async (req, res) => {
  try {
    const risk = await Risk.findByIdAndUpdate(req.params.riskId, req.body, { new: true, runValidators: true });
    if (!risk) return res.status(404).json({ success: false, message: "Risk not found" });
    res.status(200).json({ success: true, data: risk });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
