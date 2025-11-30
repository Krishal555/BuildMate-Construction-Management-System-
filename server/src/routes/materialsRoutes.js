import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from "../controller/materialController.js";

const router = express.Router();

router.get("/", protect, getMaterials);
router.post("/", protect, authorize("admin", "owner"), createMaterial);
router.put("/:id", protect, authorize("admin", "owner"), updateMaterial);
router.delete("/:id", protect, authorize("admin"), deleteMaterial);

export default router;
