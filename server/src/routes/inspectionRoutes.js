import express from "express";
import {
  createInspection,
  getInspections,
  updateInspection,
  approveInspection,
  deleteInspection,
} from "../controller/inspectionController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Create inspection with multi-image upload
router.post("/", protect, projectAccess, requirePermission("project:document"), uploadMultiple("images", 10), createInspection);

// Get inspections (filter by projectId)
router.get("/", protect, projectAccess, getInspections);

// Update inspection (can add more images)
router.put("/:id", protect, requirePermission("project:document"), uploadMultiple("images", 10), updateInspection);

// Admin: pass or fail a stage
router.put("/:id/approve", protect, requirePermission("project:document"), approveInspection);

// Delete inspection record
router.delete("/:id", protect, requirePermission("project:document"), deleteInspection);

export default router;
