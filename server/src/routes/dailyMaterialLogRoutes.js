import express from "express";
import { createDailyLog, getDailyLogs, addLogFeedback } from "../controller/dailyMaterialLogController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolveDailyLogProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router();

router.post("/", protect, projectAccess, requireAssignedProject, authorize("material:write"), createDailyLog);
router.get("/project/:projectId", protect, projectAccess, requireAssignedProject, getDailyLogs);
router.post("/:logId/feedback", protect, resolveDailyLogProject, projectAccess, requireAssignedProject, authorize("material:write"), addLogFeedback);

export default router;
