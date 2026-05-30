import mongoose from "mongoose";
import PurchaseRequest from "../models/PurchaseRequest.js";
import PaymentTransaction from "../models/PaymentTransaction.js";
import Invoice from "../models/Invoice.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { logActivity } from "../utils/logger.js";
import { addResourceFromRequestToProject } from "../utils/projectMaterials.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";
import { buildProjectMembershipQuery } from "../middleware/projectAccessMiddleware.js";

// ==================== GET ALL PURCHASE REQUESTS ====================
export const getPurchaseRequests = async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;
    let query = {};

    // Admins see all requests
    if (userRole !== "admin") {
      const userObjectId = new mongoose.Types.ObjectId(userId);

      // Find projects where user is a direct assignee or accepted project member.
      const userProjects = await Project.find(await buildProjectMembershipQuery(req.user)).select("_id");
      const projectIds = userProjects.map(p => p._id);

      // Build query based on role
      if (userRole === "supplier") {
        // Suppliers see requests where they are the supplier
        query = { supplierId: userObjectId };
      } else {
        // Other roles see requests they created or are involved in their projects
        query = {
          $or: [
            { requesterId: userObjectId },
            { projectId: { $in: projectIds } }
          ]
        };
      }
    }

    // Apply optional filters
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.paymentStatus) {
      query.paymentStatus = req.query.paymentStatus;
    }
    if (req.query.projectId) {
      query.projectId = req.query.projectId;
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      PurchaseRequest.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("projectId", "title clients engineers assignedContractors")
        .populate("requesterId", "name email phone company")
        .populate("supplierId", "name email phone company"),
      PurchaseRequest.countDocuments(query),
    ]);

    res.json({ success: true, data: requests, count: requests.length, total, page, limit });
  } catch (err) {
    console.error("Error fetching purchase requests:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch purchase requests" });
  }
};

// ==================== GET SINGLE PURCHASE REQUEST ====================
export const getPurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findById(req.params.id)
      .populate("projectId", "title clients engineers assignedContractors")
      .populate("requesterId", "name email phone company")
      .populate("supplierId", "name email phone company")
      .populate("paymentTransactionId")
      .populate("invoiceId");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    // Check authorization
    const userId = req.user._id;
    const userRole = req.user.role;

    if (userRole !== "admin") {
      const isRequester = String(request.requesterId._id) === String(userId);
      const isSupplier = String(request.supplierId._id) === String(userId);

      if (!isRequester && !isSupplier) {
        const project = await Project.findOne({
          _id: request.projectId._id,
          ...(await buildProjectMembershipQuery(req.user)),
        });
        const isProjectMember = project && (
          String(project.user) === String(userId) ||

          (project.engineers || []).some(e => String(e) === String(userId)) ||
          (project.clients || []).some(c => String(c) === String(userId)) ||
          (project.assignedContractors || []).some(c => String(c) === String(userId))
        );

        if (!isProjectMember) {
      return res.status(403).json({ success: false, message: "Unauthorized access to this request" });
        }
      }
    }

    res.json({ success: true, data: request });
  } catch (err) {
    console.error("Error fetching purchase request:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch purchase request" });
  }
};

// ==================== CREATE PURCHASE REQUEST ====================
export const createPurchaseRequest = async (req, res) => {
  try {
    const { projectId, supplierId, material, quantity, totalAmount, materialId } = req.body;

    // Validation
    if (!projectId || !supplierId || !material || !quantity) {
      return res.status(400).json({
        success: false, message: "Missing required fields: projectId, supplierId, material, and quantity are required"
      });
    }

    // Verify supplier exists and is a supplier
    const supplier = await User.findById(supplierId);
    if (!supplier) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }
    if (supplier.role !== "supplier") {
      return res.status(400).json({ success: false, message: "Selected user is not a supplier" });
    }

    // Verify project exists and requester can access it
    const project = await Project.findOne({
      _id: projectId,
      ...(req.user.role === "admin" ? {} : await buildProjectMembershipQuery(req.user)),
    });
    if (!project) {
      return res.status(403).json({ success: false, message: "Forbidden: You are not a member of this project" });
    }

    const requestData = {
      projectId,
      supplierId,
      material,
      quantity,
      totalAmount: totalAmount || 0,
      materialId: materialId || null,
      requesterId: req.user._id,
      status: "PENDING",
      paymentStatus: "Unpaid",
      paymentMethod: "None"
    };

    const request = await PurchaseRequest.create(requestData);

    const populatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    await logActivity(
      req.user._id,
      "Purchase Request Created",
      `New procurement request created for ${populatedRequest.material} in project "${populatedRequest.projectId?.title || 'Unknown'}".`
    );

    // Notify Supplier
    const notifyTitle = "New Procurement Request";
    const notifyBody = `[${populatedRequest.projectId?.title}] ${req.user.name} requested ${populatedRequest.material} (Qty: ${populatedRequest.quantity}). Please review and respond.`;

    await notifyUsers(
      [populatedRequest.supplierId?._id],
      notifyTitle,
      notifyBody,
      "request",
      {
        projectId: populatedRequest.projectId?._id,
        senderId: req.user._id,
        requestId: request._id
      }
    );

    // Notify Project Team
    const teamIds = await getProjectTeamIds(populatedRequest.projectId?._id, req.user._id);
    if (teamIds.length > 0) {
      await notifyUsers(
        teamIds,
        "New Procurement Request",
        `${req.user.name} created a procurement request for ${populatedRequest.material} in "${populatedRequest.projectId?.title}".`,
        "info",
        { projectId: populatedRequest.projectId?._id }
      );
    }

    res.status(201).json({ success: true, data: populatedRequest });
  } catch (err) {
    console.error("Error creating purchase request:", err.message);
    res.status(500).json({ success: false, message: err.message || "Failed to create purchase request" });
  }
};

// ==================== SUPPLIER ACCEPT REQUEST ====================
export const acceptRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    if (String(request.supplierId._id) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Only the supplier can accept this request" });
    }

    if (request.status !== "Requested" && request.status !== "PENDING") {
      return res.status(400).json({ success: false, message: `Cannot accept request with status: ${request.status}` });
    }

    // Update status
    await request.addStatusChange("APPROVED", req.user._id, "", notes || "");

    await logActivity(
      req.user._id,
      "Procurement Request Accepted",
      `Supplier accepted request for ${request.material} in project "${request.projectId?.title}".`
    );

    // Notify requester and project team
    const teamIds = await getProjectTeamIds(request.projectId._id, req.user._id);
    const recipients = [...new Set([
      request.requesterId._id.toString(),
      ...teamIds
    ])].filter(Boolean);

    await notifyUsers(
      recipients,
      "Procurement Request Accepted",
      `Your request for ${request.material} in "${request.projectId?.title}" has been ACCEPTED by ${request.supplierId?.name}. Proceed to payment request.`,
      "success",
      { projectId: request.projectId._id, requestId: request._id }
    );

    // Generate unique invoice number explicitly to prevent pre-validate path requirement errors
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString(36).toUpperCase();
    const invoiceNumber = `INV-${year}-${timestamp}`;

    // Create invoice
    const invoice = await Invoice.create({
      requestId: request._id,
      projectId: request.projectId._id,
      supplierId: request.supplierId._id,
      requesterId: request.requesterId._id,
      invoiceNumber,
      material: request.material,
      quantity: request.quantity,
      totalAmount: request.totalAmount || 0,
      netAmount: request.totalAmount || 0,
      status: "Sent",
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
    });

    request.invoiceId = invoice._id;
    await request.save();

    await invoice.addHistory("Sent", req.user._id, "Invoice created upon supplier acceptance");

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("invoiceId");

    res.json({ success: true, data: updatedRequest, message: "Request accepted successfully" });
  } catch (err) {
    console.error("Error accepting request:", err.message);
    res.status(500).json({ success: false, message: err.message || "Failed to accept request" });
  }
};

// ==================== SUPPLIER REJECT REQUEST ====================
export const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    if (String(request.supplierId._id) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Only the supplier can reject this request" });
    }

    if (request.status !== "Requested" && request.status !== "PENDING") {
      return res.status(400).json({ success: false, message: `Cannot reject request with status: ${request.status}` });
    }

    // Update status
    await request.addStatusChange("REJECTED", req.user._id, reason || notes || "No reason provided", notes || "");

    await logActivity(
      req.user._id,
      "Procurement Request Rejected",
      `Supplier rejected request for ${request.material} in project "${request.projectId?.title}". Reason: ${request.rejectionReason}`
    );

    // Notify requester and project team
    const teamIds = await getProjectTeamIds(request.projectId._id, req.user._id);
    const recipients = [...new Set([
      request.requesterId._id.toString(),
      ...teamIds
    ])].filter(Boolean);

    await notifyUsers(
      recipients,
      "Procurement Request Rejected",
      `Your request for ${request.material} in "${request.projectId?.title}" has been REJECTED by ${request.supplierId?.name}. Reason: ${request.rejectionReason}`,
      "warning",
      { projectId: request.projectId._id, requestId: request._id }
    );

    // Generate unique invoice number explicitly
    const year = new Date().getFullYear();
    const timestamp = Date.now().toString(36).toUpperCase();
    const invoiceNumber = `INV-${year}-${timestamp}`;

    // Create cancelled invoice for record
    const invoice = await Invoice.create({
      requestId: request._id,
      projectId: request.projectId._id,
      supplierId: request.supplierId._id,
      requesterId: request.requesterId._id,
      invoiceNumber,
      material: request.material,
      quantity: request.quantity,
      totalAmount: request.totalAmount || 0,
      netAmount: 0,
      status: "Cancelled",
      notes: `Rejected by supplier: ${request.rejectionReason}`
    });

    request.invoiceId = invoice._id;
    await request.save();

    await invoice.addHistory("Cancelled", req.user._id, request.rejectionReason || "Rejection");

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("invoiceId");

    res.json({ success: true, data: updatedRequest, message: "Request rejected" });
  } catch (err) {
    console.error("Error rejecting request:", err.message);
    res.status(500).json({ success: false, message: "Failed to reject request" });
  }
};

// ==================== CREATE PAYMENT REQUEST ====================
export const createPaymentRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    const userId = req.user._id;
    const userRole = req.user.role;
    const isRequester = String(request.requesterId._id) === String(userId);

    if (!isRequester && userRole !== "admin") {
      return res.status(403).json({ success: false, message: "Only the requester or admin can create a payment request" });
    }

    if (request.status !== "APPROVED" && request.status !== "Accepted") {
      return res.status(400).json({ success: false, message: `Cannot create payment request when purchase request status is: ${request.status}` });
    }

    // Update status to PAYMENT_PENDING
    await request.addStatusChange("PAYMENT_PENDING", req.user._id, "", notes || "Payment request sent");

    await logActivity(
      req.user._id,
      "Payment Request Created",
      `Payment request created for ${request.material} in project "${request.projectId?.title}".`
    );

    // Notify supplier
    await notifyUsers(
      [request.supplierId._id.toString()],
      "Payment Request Received",
      `Payment request for ${request.material} (NPR ${request.totalAmount}) in project "${request.projectId?.title}" has been created. Please review and respond.`,
      "info",
      { projectId: request.projectId._id, requestId: request._id }
    );

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("invoiceId");

    res.json({ success: true, data: updatedRequest, message: "Payment request created successfully" });
  } catch (err) {
    console.error("Error creating payment request:", err.message);
    res.status(500).json({ success: false, message: "Failed to create payment request" });
  }
};

// ==================== APPROVE PAYMENT REQUEST ====================
export const approvePaymentRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    const userId = req.user._id;
    const userRole = req.user.role;
    const isSupplier = String(request.supplierId._id) === String(userId);

    if (!isSupplier && userRole !== "admin") {
      return res.status(403).json({ success: false, message: "Only the supplier or admin can approve this payment request" });
    }

    if (request.status !== "PAYMENT_PENDING") {
      return res.status(400).json({ success: false, message: `Cannot approve payment request with status: ${request.status}` });
    }

    // Update status to PAYMENT_APPROVED
    await request.addStatusChange("PAYMENT_APPROVED", req.user._id, "", notes || "Payment request approved");

    await logActivity(
      req.user._id,
      "Payment Request Approved",
      `Supplier approved payment request for ${request.material} in project "${request.projectId?.title}".`
    );

    // Notify requester
    await notifyUsers(
      [request.requesterId._id.toString()],
      "Payment Request Approved",
      `Your payment request for ${request.material} (NPR ${request.totalAmount}) in project "${request.projectId?.title}" has been APPROVED. You can now proceed to pay.`,
      "success",
      { projectId: request.projectId._id, requestId: request._id }
    );

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("invoiceId");

    res.json({ success: true, data: updatedRequest, message: "Payment request approved successfully" });
  } catch (err) {
    console.error("Error approving payment request:", err.message);
    res.status(500).json({ success: false, message: "Failed to approve payment request" });
  }
};

// ==================== REJECT PAYMENT REQUEST ====================
export const rejectPaymentRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    const userId = req.user._id;
    const userRole = req.user.role;
    const isSupplier = String(request.supplierId._id) === String(userId);

    if (!isSupplier && userRole !== "admin") {
      return res.status(403).json({ success: false, message: "Only the supplier or admin can reject this payment request" });
    }

    if (request.status !== "PAYMENT_PENDING") {
      return res.status(400).json({ success: false, message: `Cannot reject payment request with status: ${request.status}` });
    }

    // Update status to PAYMENT_REJECTED
    await request.addStatusChange("PAYMENT_REJECTED", req.user._id, reason || notes || "No reason provided", notes || "");

    await logActivity(
      req.user._id,
      "Payment Request Rejected",
      `Supplier rejected payment request for ${request.material} in project "${request.projectId?.title}". Reason: ${reason || notes || "None"}`
    );

    // Notify requester
    await notifyUsers(
      [request.requesterId._id.toString()],
      "Payment Request Rejected",
      `Your payment request for ${request.material} (NPR ${request.totalAmount}) in project "${request.projectId?.title}" has been REJECTED by ${request.supplierId?.name}. Reason: ${reason || notes || "None"}`,
      "warning",
      { projectId: request.projectId._id, requestId: request._id }
    );

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("invoiceId");

    res.json({ success: true, data: updatedRequest, message: "Payment request rejected" });
  } catch (err) {
    console.error("Error rejecting payment request:", err.message);
    res.status(500).json({ success: false, message: "Failed to reject payment request" });
  }
};


// ==================== PROCESS CASH PAYMENT ====================
export const processCashPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    const userId = req.user._id;
    const userRole = req.user.role;
    const isRequester = String(request.requesterId._id) === String(userId);
    const isSupplier = String(request.supplierId._id) === String(userId);

    if (!isRequester && !isSupplier && userRole !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized to process this payment" });
    }

    if (request.status === "Requested" || request.status === "PENDING") {
      return res.status(400).json({ success: false, message: "Payment cannot be initiated before the supplier responds to the request." });
    }

    if (request.status === "Rejected" || request.status === "REJECTED" || request.status === "PAYMENT_REJECTED") {
      return res.status(400).json({ success: false, message: "Payment cannot be initiated for a rejected request." });
    }

    if (request.status !== "PAYMENT_APPROVED" && request.status !== "Accepted") {
      return res.status(400).json({ success: false, message: `Payment is not allowed for requests in status: ${request.status}. It must be PAYMENT_APPROVED.` });
    }

    if (request.paymentStatus === "Paid") {
      return res.status(400).json({ success: false, message: "This request has already been paid" });
    }

    if (request.paymentStatus === "Pending Verification") {
      return res.status(400).json({ success: false, message: "This request already has a payment pending verification." });
    }

    // Update payment status
    request.paymentMethod = "Cash";
    request.paymentStatus = "Pending Verification";
    request.statusHistory.push({
      status: request.status,
      previousStatus: request.status,
      changedBy: req.user._id,
      notes: `Cash payment initiated: ${notes || ""}`,
      changedAt: new Date()
    });
    await request.save();

    // Create payment transaction
    const transaction = await PaymentTransaction.create({
      requestId: request._id,
      projectId: request.projectId._id,
      payerId: request.requesterId._id,
      payeeId: request.supplierId._id,
      amount: request.totalAmount || 0,
      paymentMethod: "Cash",
      status: "Pending",
      notes: notes || "Cash payment initiated"
    });

    request.paymentTransactionId = transaction._id;
    await request.save();

    await logActivity(
      req.user._id,
      "Cash Payment Initiated",
      `Cash payment of NPR ${request.totalAmount} initiated for ${request.material} in project "${request.projectId?.title}".`
    );

    // Notify supplier to verify cash payment
    await notifyUsers(
      [request.supplierId._id.toString()],
      "Cash Payment Pending Verification",
      `Cash payment of NPR ${request.totalAmount} for ${request.material} has been initiated. Please verify receipt upon delivery.`,
      "warning",
      { projectId: request.projectId._id, requestId: request._id, transactionId: transaction._id }
    );

    // Update invoice status
    if (request.invoiceId) {
      await Invoice.findByIdAndUpdate(request.invoiceId, {
        status: "Sent",
        paymentTransactionId: transaction._id
      });
    }

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("paymentTransactionId");

    res.json({
      success: true,
      data: updatedRequest,
      message: "Cash payment initiated. Awaiting supplier verification."
    });
  } catch (err) {
    console.error("Error processing cash payment:", err.message);
    res.status(500).json({ success: false, message: "Failed to process cash payment" });
  }
};

// ==================== VERIFY CASH PAYMENT (Supplier) ====================
export const verifyCashPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const request = await PurchaseRequest.findById(id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    if (!request) {
      return res.status(404).json({ success: false, message: "Purchase request not found" });
    }

    if (String(request.supplierId._id) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Only the supplier can verify cash payment" });
    }

    if (request.paymentStatus !== "Pending Verification") {
      return res.status(400).json({ success: false, message: `Payment status is ${request.paymentStatus}, cannot verify` });
    }

    // Update to paid
    request.paymentStatus = "Paid";
    await request.addStatusChange("PAID", req.user._id, "", `Cash payment verified: ${notes || ""}`);

    // Update payment transaction
    await PaymentTransaction.findByIdAndUpdate(request.paymentTransactionId, {
      status: "Completed",
      paidAt: new Date(),
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
      notes: notes || "Cash payment verified by supplier"
    });

    // Update invoice
    if (request.invoiceId) {
      await Invoice.findByIdAndUpdate(request.invoiceId, {
        status: "Paid",
        paidDate: new Date(),
        paymentTransactionId: request.paymentTransactionId
      });
      await Invoice.findById(request.invoiceId).then(inv =>
        inv?.addHistory("Paid", req.user._id, "Payment verified by supplier")
      );
    }

    // Add material to project
    await addResourceFromRequestToProject(request);

    await logActivity(
      req.user._id,
      "Cash Payment Verified",
      `Cash payment of NPR ${request.totalAmount} verified for ${request.material} in project "${request.projectId?.title}".`
    );

    // Notify all stakeholders
    const teamIds = await getProjectTeamIds(request.projectId._id, req.user._id);
    const recipients = [...new Set([
      request.requesterId._id.toString(),
      ...teamIds
    ])].filter(Boolean);

    await notifyUsers(
      recipients,
      "Payment Confirmed",
      `Cash payment of NPR ${request.totalAmount} for ${request.material} has been verified. Order complete!`,
      "success",
      { projectId: request.projectId._id, requestId: request._id }
    );

    const updatedRequest = await PurchaseRequest.findById(request._id)
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("paymentTransactionId")
      .populate("invoiceId");

    res.json({
      success: true,
      data: updatedRequest,
      message: "Cash payment verified successfully. Order complete!"
    });
  } catch (err) {
    console.error("Error verifying cash payment:", err.message);
    res.status(500).json({ success: false, message: "Failed to verify cash payment" });
  }
};

// ==================== UPDATE PURCHASE REQUEST ====================
export const updatePurchaseRequest = async (req, res) => {
  try {
    const originalRequest = await PurchaseRequest.findById(req.params.id);
    if (!originalRequest)
      return res.status(404).json({ success: false, message: "Purchase request not found" });

    const userId = req.user._id;
    const userRole = req.user.role;
    const isRequester = String(originalRequest.requesterId?._id || originalRequest.requesterId) === String(userId);
    const isSupplier = String(originalRequest.supplierId?._id || originalRequest.supplierId) === String(userId);
    const isProjectMember = await Project.exists({
      _id: originalRequest.projectId,
      ...(userRole === "admin" ? {} : await buildProjectMembershipQuery(req.user)),
    });

    if (userRole !== "admin" && !isRequester && !isSupplier && !isProjectMember) {
      return res.status(403).json({ success: false, message: "Unauthorized access to this request" });
    }

    // Prevent unauthorized status changes
    const allowedUpdates = { ...req.body };
    if (!["admin"].includes(userRole)) {
      // Non-admins cannot directly change status through update
      delete allowedUpdates.status;
      delete allowedUpdates.paymentStatus;
    }

    const updatedRequest = await PurchaseRequest.findByIdAndUpdate(
      req.params.id,
      allowedUpdates,
      { new: true, runValidators: true }
    )
      .populate("projectId", "title clients")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email");

    // Automatically add to project materials if status changed to 'Paid'
    if (updatedRequest.paymentStatus === "Paid" && originalRequest.paymentStatus !== "Paid") {
      await addResourceFromRequestToProject(updatedRequest);

      const teamIds = await getProjectTeamIds(updatedRequest.projectId?._id, req.user._id);
      const recipients = [...new Set([
        ...teamIds,
        updatedRequest.supplierId?._id?.toString(),
        updatedRequest.requesterId?._id?.toString()
      ])].filter(Boolean);

      await notifyUsers(
        recipients,
        "Material Paid",
        `Payment for ${updatedRequest.material} has been confirmed for project "${updatedRequest.projectId?.title}".`,
        "success",
        { projectId: updatedRequest.projectId?._id }
      );
    }

    // Notify about status updates
    if (updatedRequest.status !== originalRequest.status) {
      const teamIds = await getProjectTeamIds(updatedRequest.projectId?._id, req.user._id);
      const recipients = [...new Set([
        ...teamIds,
        updatedRequest.supplierId?._id?.toString(),
        updatedRequest.requesterId?._id?.toString()
      ])].filter(Boolean);

      await notifyUsers(
        recipients,
        `Request ${updatedRequest.status}`,
        `Status of ${updatedRequest.material} in "${updatedRequest.projectId?.title}" changed to ${updatedRequest.status.toLowerCase()}.`,
        updatedRequest.status === "Accepted" ? "success" : "warning",
        { projectId: updatedRequest.projectId?._id }
      );
    }

    res.json({ success: true, data: updatedRequest });
  } catch (err) {
    console.error("Error updating purchase request:", err.message);
    res.status(500).json({ success: false, message: "Failed to update purchase request" });
  }
};

// ==================== DELETE PURCHASE REQUEST ====================
export const deletePurchaseRequest = async (req, res) => {
  try {
    const request = await PurchaseRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: "Purchase request not found" });

    const userId = req.user._id;
    const userRole = req.user.role;
    const isRequester = String(request.requesterId?._id || request.requesterId) === String(userId);

    if (!isRequester && userRole !== "admin") {
      return res.status(403).json({ success: false, message: "Only the requester or admin can delete this request" });
    }

    if (request.status !== "Requested") {
      return res.status(400).json({ success: false, message: `Cannot delete request with status: ${request.status}` });
    }

    await PurchaseRequest.findByIdAndDelete(req.params.id);
    await logActivity(req.user._id, "Purchase Request Deleted", `Request for ${request.material} was deleted.`);

    res.json({ success: true, message: "Purchase request deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to delete" });
  }
};

// ==================== ADD FEEDBACK/RATING ====================
export const addRequestFeedback = async (req, res) => {
  try {
    const { feedback, rating } = req.body;
    const request = await PurchaseRequest.findById(req.params.id).populate("projectId");

    if (!request) return res.status(404).json({ success: false, message: "Request not found" });

    const isClient = Array.isArray(request.projectId?.clients) &&
      request.projectId.clients.some(c => c.toString() === req.user._id);

    if (!isClient && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Only the project client can provide feedback" });
    }

    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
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

// ==================== GET SUPPLIER DASHBOARD STATS ====================
export const getSupplierDashboardStats = async (req, res) => {
  try {
    const supplierId = req.user._id;

    const stats = await PurchaseRequest.aggregate([
      { $match: { supplierId: new mongoose.Types.ObjectId(supplierId) } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalValue: { $sum: "$totalAmount" }
        }
      }
    ]);

    const result = {
      pending: 0,
      accepted: 0,
      rejected: 0,
      paid: 0,
      totalValue: 0
    };

    stats.forEach(stat => {
      switch (stat._id) {
        case "Requested":
          result.pending = stat.count;
          break;
        case "Accepted":
          result.accepted = stat.count;
          result.totalValue += stat.totalValue;
          break;
        case "Rejected":
          result.rejected = stat.count;
          break;
        case "Paid":
          result.paid = stat.count;
          result.totalValue += stat.totalValue;
          break;
      }
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error("Error fetching supplier stats:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch supplier dashboard stats" });
  }
};

// ==================== GET PROCUREMENT HISTORY/REPORTS ====================
export const getProcurementHistory = async (req, res) => {
  try {
    const { startDate, endDate, status, paymentStatus } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;

    let query = {};

    // Filter by date range
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Filter by status
    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;

    // Role-based filtering
    if (userRole === "supplier") {
      query.supplierId = userId;
    } else if (userRole !== "admin") {
      const userProjects = await Project.find(await buildProjectMembershipQuery(req.user)).select("_id");
      const projectIds = userProjects.map(p => p._id);

      query.$or = [
        { requesterId: userId },
        { projectId: { $in: projectIds } }
      ];
    }

    const requests = await PurchaseRequest.find(query)
      .sort({ createdAt: -1 })
      .populate("projectId", "title")
      .populate("requesterId", "name email")
      .populate("supplierId", "name email")
      .populate("paymentTransactionId")
      .populate("invoiceId");

    res.json({ success: true, data: requests, count: requests.length });
  } catch (err) {
    console.error("Error fetching procurement history:", err.message);
    res.status(500).json({ success: false, message: "Failed to fetch procurement history" });
  }
};
