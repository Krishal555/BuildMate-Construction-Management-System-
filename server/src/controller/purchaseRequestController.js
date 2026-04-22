import mongoose from "mongoose";
import PurchaseRequest from "../models/PurchaseRequest.js";
import Project from "../models/Project.js";
import { logActivity } from "../utils/logger.js";
import { addResourceFromRequestToProject } from "../utils/projectMaterials.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";

// Get all purchase requests (filtered by user role)
export const getPurchaseRequests = async (req, res) => {
  try {
    const userId = req.user._id;
    let query = {};

    // Admins see all. Owners, Contractors, Suppliers, and Clients see their involved requests.
    if (req.user.role !== "admin") {
      const userObjectId = new mongoose.Types.ObjectId(userId);
      const userProjects = await Project.find({
        $or: [
          { user: userId },
          { clients: userId },
          { projectManager: userId },
          { engineers: userId }
        ]
      }).select("_id");
      const projectIds = userProjects.map(p => p._id);

      query = {
        $or: [
          { requesterId: userObjectId },
          { supplierId: userObjectId },
          { projectId: { $in: projectIds } }
        ]
      };
    }

    const requests = await PurchaseRequest.find(query)
      .sort({ createdAt: -1 })
      .populate("projectId", "title clients")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    res.json({ success: true, data: requests });
  } catch (err) {
    console.error("Error fetching purchase requests:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch purchase requests" });
  }
};

// Create a purchase request
export const createPurchaseRequest = async (req, res) => {
  try {
    // Automatically set requesterId from the authenticated user
    const requestData = {
      ...req.body,
      requesterId: req.user._id
    };

    const request = await PurchaseRequest.create(requestData);

    const populatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    await logActivity(req.user._id, "Purchase Request Created", `New request created for project "${populatedRequest.projectId?.title || 'Unknown'}".`);

    // Notify Project Team + Supplier
    const notifyTitle = "New Purchase Request";
    const notifyBody  = `[${populatedRequest.projectId?.title}] ${req.user.name} requested ${populatedRequest.material}.`;
    
    const teamIds = await getProjectTeamIds(populatedRequest.projectId?._id, req.user._id);
    const usersToNotify = [...new Set([...teamIds, populatedRequest.supplierId?._id])];

    await notifyUsers(usersToNotify.filter(Boolean), notifyTitle, notifyBody, "request", { 
      projectId: populatedRequest.projectId?._id,
      senderId: req.user._id 
    });

    res.status(201).json({ success: true, data: populatedRequest });
  } catch (err) {
    console.error("Error creating purchase request:", err.message);
    res.status(500).json({ message: err.message || "Failed to create purchase request" });
  }
};

// Update a purchase request (approve/reject/pay)
export const updatePurchaseRequest = async (req, res) => {
  try {
    const originalRequest = await PurchaseRequest.findById(req.params.id);
    if (!originalRequest)
      return res.status(404).json({ message: "Purchase request not found" });

    const updatedRequest = await PurchaseRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate("projectId", "title clients")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    // Automatically add to project materials if status changed to 'Paid'
    if (updatedRequest.paymentStatus === "Paid" && originalRequest.paymentStatus !== "Paid") {
      await addResourceFromRequestToProject(updatedRequest);

      // Notify Team + Supplier
      const teamIds = await getProjectTeamIds(updatedRequest.projectId?._id, req.user._id);
      const recipients = [...new Set([...teamIds, updatedRequest.supplierId?._id?.toString(), updatedRequest.requesterId?._id?.toString()])].filter(Boolean);
      
      await notifyUsers(
        recipients,
        "Material Paid",
        `Payment for ${updatedRequest.material} has been confirmed for project "${updatedRequest.projectId?.title}".`,
        "success",
        { projectId: updatedRequest.projectId?._id }
      );
    }

    // Notify about status updates (Approved/Rejected)
    if (updatedRequest.status !== originalRequest.status) {
      const teamIds = await getProjectTeamIds(updatedRequest.projectId?._id, req.user._id);
      const recipients = [...new Set([...teamIds, updatedRequest.supplierId?._id?.toString(), updatedRequest.requesterId?._id?.toString()])].filter(Boolean);

      await notifyUsers(
        recipients,
        `Request ${updatedRequest.status}`,
        `Status of ${updatedRequest.material} in "${updatedRequest.projectId?.title}" changed to ${updatedRequest.status.toLowerCase()}.`,
        updatedRequest.status === "Approved" ? "success" : "warning",
        { projectId: updatedRequest.projectId?._id }
      );
    }

    res.json({ success: true, data: updatedRequest });
  } catch (err) {
    console.error("Error updating purchase request:", err.message);
    res.status(500).json({ message: "Failed to update purchase request" });
  }
};

// DELETE a purchase request
export const deletePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ message: "Purchase request not found" });
    await logActivity(req.user._id, "Purchase Request Deleted", `Request "${request._id}" was deleted.`);
    res.json({ message: "Purchase request deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete" });
  }
};

// POST /api/purchase-requests/:id/feedback
export const addRequestFeedback = async (req, res) => {
  try {
    const { feedback, rating } = req.body;
    const request = await PurchaseRequest.findById(req.params.id).populate("projectId");
    if (!request) return res.status(404).json({ message: "Request not found" });

    // Only project clients can evaluate
    const isClient = Array.isArray(request.projectId?.clients) && request.projectId.clients.some(c => c.toString() === req.user._id);
    if (!isClient && req.user.role !== "admin") {
      return res.status(403).json({ message: "Only the project client can provide feedback" });
    }

    request.feedback = feedback;
    request.rating = rating;
    await request.save();

    res.json({ success: true, data: request });
  } catch (err) {
    console.error("PR Feedback Error:", err);
    res.status(500).json({ success: false, message: "Error adding feedback" });
  }
};
