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

const router = express.Router();

// Create inspection with multi-image upload
router.post("/", protect, uploadMultiple("images", 10), createInspection);

// Get inspections (filter by projectId)
router.get("/", protect, getInspections);

// Update inspection (can add more images)
router.put("/:id", protect, uploadMultiple("images", 10), updateInspection);

// Admin: pass or fail a stage
router.put("/:id/approve", protect, approveInspection);

// Delete inspection record
router.delete("/:id", protect, deleteInspection);

export default router;
