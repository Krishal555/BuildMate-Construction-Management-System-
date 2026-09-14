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
import { resolveInspectionProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";
import { createInspectionValidator, approveInspectionValidator } from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post("/", protect, createInspectionValidator, validate, uploadMultiple("images", 10), projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("inspection:write"), createInspection);
router.get("/", protect, projectAccess, requireAssignedProject, getInspections);
router.put("/:id", protect, resolveInspectionProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("inspection:write"), uploadMultiple("images", 10), updateInspection);
router.put("/:id/approve", protect, resolveInspectionProject, approveInspectionValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("inspection:approve"), approveInspection);
router.delete("/:id", protect, resolveInspectionProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("inspection:write"), deleteInspection);

export default router;
