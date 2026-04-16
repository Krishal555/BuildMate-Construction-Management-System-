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

const router = express.Router();

// Create survey (with optional report file upload)
router.post("/", protect, upload.single("surveyReport"), createSurvey);

// Get surveys (filter by projectId via query param)
router.get("/", protect, getSurveys);

// Update survey data (with optional report re-upload)
router.put("/:id", protect, upload.single("surveyReport"), updateSurvey);

// Approve or reject a survey
router.put("/:id/approve", protect, approveSurvey);

// Delete survey
router.delete("/:id", protect, deleteSurvey);

export default router;
