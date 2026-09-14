import express from "express";
import {
  uploadDocument,
  getDocuments,
  deleteDocument,
  approveDocument,
  rejectDocument,
} from "../controller/documentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolveDocumentProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { hasProjectPermission } from "../utils/permissions.js";

const router = express.Router();

// Upload — contractor/engineer/owner only (document:create)
router.post(
  "/",
  protect,
  projectAccess,
  requireAssignedProject,
  hasProjectPermission("document:create"),
  uploadDocument
);

// List documents
router.get("/", protect, getDocuments);

// Delete — uploader or owner/contractor/engineer (document:delete)
router.delete(
  "/:id",
  protect,
  resolveDocumentProject,
  projectAccess,
  requireAssignedProject,
  hasProjectPermission("document:delete"),
  deleteDocument
);

// Approve — client or owner (document:approve)
router.patch(
  "/:id/approve",
  protect,
  resolveDocumentProject,
  projectAccess,
  requireAssignedProject,
  hasProjectPermission("document:approve"),
  approveDocument
);

// Reject — client or owner (document:reject)
router.patch(
  "/:id/reject",
  protect,
  resolveDocumentProject,
  projectAccess,
  requireAssignedProject,
  hasProjectPermission("document:reject"),
  rejectDocument
);

export default router;
