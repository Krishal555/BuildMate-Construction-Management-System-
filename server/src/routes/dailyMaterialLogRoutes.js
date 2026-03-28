import express from "express";
import { createDailyLog, getDailyLogs, addLogFeedback } from "../controller/dailyMaterialLogController.js";
import { protect } from "../middleware/authMiddleware.js"; // Assuming authentication is required

const router = express.Router();

router.post("/", protect, createDailyLog);
router.get("/project/:projectId", protect, getDailyLogs);
router.post("/:logId/feedback", protect, addLogFeedback);

export default router;
