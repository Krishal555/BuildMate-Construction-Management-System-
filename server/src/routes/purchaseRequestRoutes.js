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
import {
  createPurchaseRequestValidator,
  updatePurchaseRequestValidator,
  acceptRejectValidator,
  paymentRequestValidator,
  feedbackValidator,
} from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.get("/", protect, getPurchaseRequests);
router.get("/history", protect, getProcurementHistory);
router.get("/stats/supplier", protect, getSupplierDashboardStats);
router.get("/:id", protect, getPurchaseRequest);
router.post("/", protect, requireClientReadOnly, createPurchaseRequestValidator, validate, projectAccess, requireContractorOrEngineer, requireAssignedProject, createPurchaseRequest);
router.put("/:id", protect, requireClientReadOnly, updatePurchaseRequestValidator, validate, updatePurchaseRequest);
router.delete("/:id", protect, requireClientReadOnly, deletePurchaseRequest);

router.post("/:id/accept", protect, requireClientReadOnly, requireSupplier, acceptRejectValidator, validate, acceptRequest);
router.post("/:id/reject", protect, requireClientReadOnly, requireSupplier, acceptRejectValidator, validate, rejectRequest);

router.post("/:id/payment-request", protect, requireClientReadOnly, paymentRequestValidator, validate, createPaymentRequest);
router.post("/:id/payment-request/approve", protect, requireClientReadOnly, paymentRequestValidator, validate, approvePaymentRequest);
router.post("/:id/payment-request/reject", protect, requireClientReadOnly, paymentRequestValidator, validate, rejectPaymentRequest);

router.post("/:id/pay/cash", protect, requireClientReadOnly, processCashPayment);
router.post("/:id/verify-cash", protect, requireClientReadOnly, verifyCashPayment);

router.post("/:id/feedback", protect, requireClientReadOnly, feedbackValidator, validate, addRequestFeedback);

export default router;
