// routes/statsRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getUserStats } from "../controller/statsController.js";

const router = express.Router();

// GET /api/stats
router.get("/", protect, getUserStats);

export default router;