import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireClientReadOnly } from "../utils/membershipValidator.js";
import { initiateKhaltiPayment, verifyKhaltiPayment, getPaymentStatus } from "../controller/khaltiController.js";

const router = express.Router();

router.post("/initiate", protect, requireClientReadOnly, initiateKhaltiPayment);
router.post("/verify", protect, requireClientReadOnly, verifyKhaltiPayment);
router.get("/status/:requestId", protect, getPaymentStatus);

export default router;
