import express from "express";
import {
  createBOQ,
  getBOQ,
  updateBOQ,
  approveBOQ,
  deleteBOQ,
} from "../controller/boqController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create or upsert a BOQ for a project
router.post("/", protect, createBOQ);

// Get BOQ (filter by projectId)
router.get("/", protect, getBOQ);

// Update BOQ items (auto-recalculates totals via pre-save hook)
router.put("/:id", protect, updateBOQ);

// Approve / finalize BOQ
router.put("/:id/approve", protect, approveBOQ);

// Delete BOQ
router.delete("/:id", protect, deleteBOQ);

export default router;
