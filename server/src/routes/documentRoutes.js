import express from "express";
import { uploadDocument, getDocuments, deleteDocument } from "../controller/documentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolveDocumentProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router();

router.post("/", protect, projectAccess, requireAssignedProject, authorize("project:write"), uploadDocument);
router.get("/", protect, getDocuments);
router.delete("/:id", protect, resolveDocumentProject, projectAccess, requireAssignedProject, authorize("project:write"), deleteDocument);

export default router;
