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
import { resolveSurveyProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";



const router = express.Router();

router.post("/", protect, upload.single("surveyReport"), projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("survey:write"), createSurvey);
router.get("/", protect, projectAccess, requireAssignedProject, getSurveys);
router.put("/:id", protect, resolveSurveyProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("survey:write"), upload.single("surveyReport"), updateSurvey);
router.put("/:id/approve", protect, resolveSurveyProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("survey:approve"), approveSurvey);
router.delete("/:id", protect, resolveSurveyProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("survey:write"), deleteSurvey);

export default router;
