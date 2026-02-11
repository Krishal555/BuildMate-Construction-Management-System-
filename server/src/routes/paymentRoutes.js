import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { initiateKhaltiPayment, verifyKhaltiPayment } from "../controller/khaltiController.js";

const router = express.Router();

router.post("/initiate", protect, initiateKhaltiPayment);
router.post("/verify", protect, verifyKhaltiPayment);

export default router;
