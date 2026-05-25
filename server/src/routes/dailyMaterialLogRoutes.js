import express from "express";
import { createDailyLog, getDailyLogs, addLogFeedback } from "../controller/dailyMaterialLogController.js";
import { protect } from "../middleware/authMiddleware.js"; // Assuming authentication is required
import { projectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router();

router.post("/", protect, projectAccess, createDailyLog);
router.get("/project/:projectId", protect, projectAccess, getDailyLogs);
router.post("/:logId/feedback", protect, addLogFeedback);

export default router;
