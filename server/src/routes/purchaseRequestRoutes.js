import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireClientReadOnly } from "../utils/membershipValidator.js";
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
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireContractorOrEngineer, requireSupplier, requireAssignedProject } from "../middleware/rbac.js";

const router = express.Router();

router.get("/", protect, getPurchaseRequests);
router.get("/history", protect, getProcurementHistory);
router.get("/stats/supplier", protect, getSupplierDashboardStats);
router.get("/:id", protect, getPurchaseRequest);
router.post("/", protect, requireClientReadOnly, projectAccess, requireContractorOrEngineer, requireAssignedProject, createPurchaseRequest);
router.put("/:id", protect, requireClientReadOnly, updatePurchaseRequest);
router.delete("/:id", protect, requireClientReadOnly, deletePurchaseRequest);

router.post("/:id/accept", protect, requireClientReadOnly, requireSupplier, acceptRequest);
router.post("/:id/reject", protect, requireClientReadOnly, requireSupplier, rejectRequest);

router.post("/:id/payment-request", protect, requireClientReadOnly, createPaymentRequest);
router.post("/:id/payment-request/approve", protect, requireClientReadOnly, approvePaymentRequest);
router.post("/:id/payment-request/reject", protect, requireClientReadOnly, rejectPaymentRequest);

router.post("/:id/pay/cash", protect, requireClientReadOnly, processCashPayment);
router.post("/:id/verify-cash", protect, requireClientReadOnly, verifyCashPayment);

router.post("/:id/feedback", protect, requireClientReadOnly, addRequestFeedback);

export default router;
