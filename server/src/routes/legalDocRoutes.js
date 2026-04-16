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

const router = express.Router();

// Submit / upload a single document (one per docType per project)
router.post("/", protect, upload.single("file"), submitLegalDocs);

// Get legal docs for a project
router.get("/", protect, getLegalDocs);

// Admin/Engineer: overall review
router.put("/:id/review", protect, reviewLegalDocs);

// Admin/Engineer: per-document status update
router.put("/:id/documents/:docId", protect, reviewDocumentItem);

// Delete entire legal doc record
router.delete("/:id", protect, deleteLegalDoc);

export default router;
