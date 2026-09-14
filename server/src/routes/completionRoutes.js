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
import { resolveCompletionProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";
import { createCompletionValidator, engineerSignOffValidator, issueCertificateValidator } from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post(
  "/",
  protect,
  createCompletionValidator,
  validate,
  uploadFields([
    { name: "asBuiltDrawing", maxCount: 1 },
    { name: "finalPhotos", maxCount: 20 },
  ]),
  projectAccess,
  requireAssignedProject,
  requireProjectWriteAccess,
  authorize("completion:write"),
  createCompletion
);

router.get("/", protect, projectAccess, requireAssignedProject, getCompletion);
router.put("/:id/engineer-signoff", protect, resolveCompletionProject, engineerSignOffValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("completion:signoff"), engineerSignOff);
router.put("/:id/issue", protect, resolveCompletionProject, issueCertificateValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("completion:issue"), issueCertificate);
router.delete("/:id/photos/:photoIndex", protect, resolveCompletionProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("completion:write"), deleteCompletionPhoto);

export default router;
