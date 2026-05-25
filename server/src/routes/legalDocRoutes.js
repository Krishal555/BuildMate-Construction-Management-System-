import express from "express";
import {
  submitLegalDocs,
  getLegalDocs,
  reviewLegalDocs,
  reviewDocumentItem,
  deleteLegalDoc,
} from "../controller/legalDocController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Submit / upload a single document (one per docType per project)
router.post("/", protect, projectAccess, requirePermission("project:document"), upload.single("file"), submitLegalDocs);

// Get legal docs for a project
router.get("/", protect, projectAccess, getLegalDocs);

// Admin/Engineer: overall review
router.put("/:id/review", protect, requirePermission("project:document"), reviewLegalDocs);

// Admin/Engineer: per-document status update
router.put("/:id/documents/:docId", protect, requirePermission("project:document"), reviewDocumentItem);

// Delete entire legal doc record
router.delete("/:id", protect, requirePermission("project:document"), deleteLegalDoc);

export default router;
