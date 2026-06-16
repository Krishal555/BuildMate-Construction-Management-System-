// routes/statsRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getUserStats, getGlobalSummary } from "../controller/statsController.js";

const router = express.Router();

// GET /api/stats
router.get("/", protect, getUserStats);

// GET /api/stats/summary (Public)
router.get("/summary", getGlobalSummary);

export default router;