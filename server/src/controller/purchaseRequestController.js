import PurchaseRequest from "../models/PurchaseRequest.js";

// Get all purchase requests
export const getPurchaseRequests = async (req, res) => {
  try {
    const requests = await PurchaseRequest.find()
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");
    res.json(requests);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Create purchase request
export const createPurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.create(req.body);
    res.status(201).json(request);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Update purchase request (approve/reject)
export const updatePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!request) return res.status(404).json({ message: "Purchase request not found" });
    res.json(request);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Delete purchase request
export const deletePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ message: "Purchase request not found" });
    res.json({ message: "Purchase request deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
