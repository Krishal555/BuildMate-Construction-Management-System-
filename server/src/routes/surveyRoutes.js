import express from "express";
import {
  createSurvey,
  getSurveys,
  updateSurvey,
  approveSurvey,
  deleteSurvey,
} from "../controller/surveyController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Create survey (with optional report file upload)
router.post("/", protect, projectAccess, requirePermission("project:document"), upload.single("surveyReport"), createSurvey);

// Get surveys (filter by projectId via query param)
router.get("/", protect, projectAccess, getSurveys);

// Update survey data (with optional report re-upload)
router.put("/:id", protect, requirePermission("project:document"), upload.single("surveyReport"), updateSurvey);

// Approve or reject a survey
router.put("/:id/approve", protect, requirePermission("project:document"), approveSurvey);

// Delete survey
router.delete("/:id", protect, requirePermission("project:document"), deleteSurvey);

export default router;
