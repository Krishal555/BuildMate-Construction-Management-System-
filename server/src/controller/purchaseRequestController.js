import PurchaseRequest from "../models/PurchaseRequest.js";

// Get all purchase requests
export const getPurchaseRequests = async (req, res) => {
  try {
    const requests = await PurchaseRequest.find()
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    res.json(requests); // return array
  } catch (err) {
    console.error("Error fetching purchase requests:", err.message);
    res.status(500).json({ message: "Failed to fetch purchase requests" });
  }
};

// Create a purchase request
export const createPurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.create(req.body);
    res.status(201).json(request);
  } catch (err) {
    console.error("Error creating purchase request:", err.message);
    res.status(500).json({ message: "Failed to create purchase request" });
  }
};

// Update a purchase request (approve/reject)
export const updatePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!request)
      return res.status(404).json({ message: "Purchase request not found" });

    res.json(request);
  } catch (err) {
    console.error("Error updating purchase request:", err.message);
    res.status(500).json({ message: "Failed to update purchase request" });
  }
};

// Delete a purchase request
export const deletePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findByIdAndDelete(req.params.id);

    if (!request)
      return res.status(404).json({ message: "Purchase request not found" });

    res.json({ message: "Purchase request deleted successfully" });
  } catch (err) {
    console.error("Error deleting purchase request:", err.message);
    res.status(500).json({ message: "Failed to delete purchase request" });
  }
};
