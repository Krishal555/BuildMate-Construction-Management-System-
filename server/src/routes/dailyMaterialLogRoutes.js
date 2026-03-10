import express from "express";
import { createDailyLog, getDailyLogs } from "../controller/dailyMaterialLogController.js";
import { protect } from "../middleware/authMiddleware.js"; // Assuming authentication is required

const router = express.Router();

router.post("/", protect, createDailyLog);
router.get("/project/:projectId", protect, getDailyLogs);

export default router;
