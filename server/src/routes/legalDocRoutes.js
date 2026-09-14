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
import { resolveLegalDocProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";
import { legalDocValidator, reviewLegalDocsValidator } from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post("/", protect, legalDocValidator, validate, upload.single("file"), projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("legal:write"), submitLegalDocs);
router.get("/", protect, projectAccess, requireAssignedProject, getLegalDocs);
router.put("/:id/review", protect, resolveLegalDocProject, reviewLegalDocsValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("legal:approve"), reviewLegalDocs);
router.put("/:id/documents/:docId", protect, resolveLegalDocProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("legal:approve"), reviewDocumentItem);
router.delete("/:id", protect, resolveLegalDocProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("legal:write"), deleteLegalDoc);

export default router;
