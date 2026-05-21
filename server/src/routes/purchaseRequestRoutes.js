import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getPurchaseRequests,
  getPurchaseRequest,
  createPurchaseRequest,
  acceptRequest,
  rejectRequest,
  processCashPayment,
  verifyCashPayment,
  updatePurchaseRequest,
  deletePurchaseRequest,
  addRequestFeedback,
  getSupplierDashboardStats,
  getProcurementHistory,
  createPaymentRequest,
  approvePaymentRequest,
  rejectPaymentRequest
} from "../controller/purchaseRequestController.js";

const router = express.Router();

// Main CRUD routes
router.get("/", protect, getPurchaseRequests);
router.get("/history", protect, getProcurementHistory);
router.get("/stats/supplier", protect, getSupplierDashboardStats);
router.get("/:id", protect, getPurchaseRequest);
router.post("/", protect, createPurchaseRequest);
router.put("/:id", protect, updatePurchaseRequest);
router.delete("/:id", protect, deletePurchaseRequest);

// Supplier workflow actions
router.post("/:id/accept", protect, acceptRequest);
router.post("/:id/reject", protect, rejectRequest);

// Payment request stage actions
router.post("/:id/payment-request", protect, createPaymentRequest);
router.post("/:id/payment-request/approve", protect, approvePaymentRequest);
router.post("/:id/payment-request/reject", protect, rejectPaymentRequest);

// Payment workflow actions
router.post("/:id/pay/cash", protect, processCashPayment);
router.post("/:id/verify-cash", protect, verifyCashPayment);

// Feedback and rating
router.post("/:id/feedback", protect, addRequestFeedback);

export default router;