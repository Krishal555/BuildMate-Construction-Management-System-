import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from "../controller/materialController.js";

const router = express.Router();

router.get("/", protect, getMaterials); // admin sees all, user sees own
router.post("/", protect, requireAdmin, createMaterial);
router.put("/:id", protect, requireAdmin, updateMaterial);
router.delete("/:id", protect, requireAdmin, deleteMaterial);

export default router;
