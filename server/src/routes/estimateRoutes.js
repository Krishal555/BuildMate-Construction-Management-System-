import express from "express";
import { saveEstimate, getEstimates } from "../controller/estimateController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Using mock auth if verifyAuth not fully working, but let's assume it works
router.post("/", protect, saveEstimate);
router.get("/", protect, getEstimates);

export default router;
