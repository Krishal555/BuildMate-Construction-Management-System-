import express from "express";
import {
  createPermit,
  uploadPlan,
  getPermits,
  submitPermit,
  reviewPermit,
  deletePlan,
} from "../controller/designPermitController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Create a permit record (no files — plans uploaded separately)
router.post("/", protect, projectAccess, requirePermission("project:document"), createPermit);

// Get permits (filter by projectId)
router.get("/", protect, projectAccess, getPermits);

// Upload a single plan to an existing permit
router.post("/:id/upload-plan", protect, requirePermission("project:document"), upload.single("plan"), uploadPlan);

// Submit permit for admin review
router.put("/:id/submit", protect, requirePermission("project:document"), submitPermit);

// Admin: approve or reject permit (generates permit number on approval)
router.put("/:id/review", protect, requirePermission("project:document"), reviewPermit);

// Delete a specific plan from permit
router.delete("/:id/plans/:planId", protect, requirePermission("project:document"), deletePlan);

export default router;
