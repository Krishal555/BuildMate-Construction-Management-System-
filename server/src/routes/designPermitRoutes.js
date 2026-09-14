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
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolvePermitProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";
import { createPermitValidator, reviewPermitValidator, submitPermitValidator } from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post("/", protect, createPermitValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("permit:write"), createPermit);
router.get("/", protect, projectAccess, requireAssignedProject, getPermits);
router.post("/:id/upload-plan", protect, resolvePermitProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("permit:write"), upload.single("plan"), uploadPlan);
router.put("/:id/submit", protect, resolvePermitProject, submitPermitValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("permit:write"), submitPermit);
router.put("/:id/review", protect, resolvePermitProject, reviewPermitValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("permit:approve"), reviewPermit);
router.delete("/:id/plans/:planId", protect, resolvePermitProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("permit:write"), deletePlan);

export default router;
