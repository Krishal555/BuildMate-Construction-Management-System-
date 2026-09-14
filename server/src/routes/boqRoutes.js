import express from "express";
import {
  createBOQ,
  getBOQ,
  updateBOQ,
  approveBOQ,
  deleteBOQ,
} from "../controller/boqController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolveBOQProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";
import { requireProjectWriteAccess } from "../utils/membershipValidator.js";
import { createBOQValidator } from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

const router = express.Router();

router.post("/", protect, createBOQValidator, validate, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("boq:write"), createBOQ);
router.get("/", protect, projectAccess, requireAssignedProject, getBOQ);
router.put("/:id", protect, resolveBOQProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("boq:write"), updateBOQ);
router.put("/:id/approve", protect, resolveBOQProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("boq:approve"), approveBOQ);
router.delete("/:id", protect, resolveBOQProject, projectAccess, requireAssignedProject, requireProjectWriteAccess, authorize("boq:write"), deleteBOQ);

export default router;
