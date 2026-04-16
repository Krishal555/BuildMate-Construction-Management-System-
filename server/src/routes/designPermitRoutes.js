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

const router = express.Router();

// Create a permit record (no files — plans uploaded separately)
router.post("/", protect, createPermit);

// Get permits (filter by projectId)
router.get("/", protect, getPermits);

// Upload a single plan to an existing permit
router.post("/:id/upload-plan", protect, upload.single("plan"), uploadPlan);

// Submit permit for admin review
router.put("/:id/submit", protect, submitPermit);

// Admin: approve or reject permit (generates permit number on approval)
router.put("/:id/review", protect, reviewPermit);

// Delete a specific plan from permit
router.delete("/:id/plans/:planId", protect, deletePlan);

export default router;
