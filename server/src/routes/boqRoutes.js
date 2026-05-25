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
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// Create or upsert a BOQ for a project
router.post("/", protect, projectAccess, requirePermission("boq:write"), createBOQ);

// Get BOQ (filter by projectId)
router.get("/", protect, projectAccess, requirePermission("boq:read"), getBOQ);

// Update BOQ items (auto-recalculates totals via pre-save hook)
router.put("/:id", protect, requirePermission("boq:write"), updateBOQ);

// Approve / finalize BOQ
router.put("/:id/approve", protect, requirePermission("boq:write"), approveBOQ);

// Delete BOQ
router.delete("/:id", protect, requirePermission("boq:write"), deleteBOQ);

export default router;
