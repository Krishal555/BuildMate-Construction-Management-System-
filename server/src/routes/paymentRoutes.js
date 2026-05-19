import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { initiateKhaltiPayment, verifyKhaltiPayment, getPaymentStatus } from "../controller/khaltiController.js";

const router = express.Router();

router.post("/initiate", protect, initiateKhaltiPayment);
router.post("/verify", protect, verifyKhaltiPayment);
router.get("/status/:requestId", protect, getPaymentStatus);

export default router;
