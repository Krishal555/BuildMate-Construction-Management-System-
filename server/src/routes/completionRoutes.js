import express from "express";
import {
  createCompletion,
  getCompletion,
  engineerSignOff,
  issueCertificate,
  deleteCompletionPhoto,
} from "../controller/completionController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadFields } from "../middleware/uploadMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Create completion record with as-built drawing + final photos
router.post(
  "/",
  protect,
  projectAccess,
  requirePermission("project:document"),
  uploadFields([
    { name: "asBuiltDrawing", maxCount: 1 },
    { name: "finalPhotos", maxCount: 20 },
  ]),
  createCompletion
);

// Get completion records
router.get("/", protect, projectAccess, getCompletion);

// Engineer sign-off
router.put("/:id/engineer-signoff", protect, requirePermission("project:document"), engineerSignOff);

// Admin: issue the certificate (validates all inspections + sign-off)
router.put("/:id/issue", protect, requirePermission("project:document"), issueCertificate);

// Delete a final photo by index
router.delete("/:id/photos/:photoIndex", protect, requirePermission("project:document"), deleteCompletionPhoto);

export default router;
