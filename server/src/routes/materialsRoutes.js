import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from "../controller/materialController.js";

const router = express.Router();

router.get("/", protect, getMaterials); // user sees their own, admin sees all
router.post("/", protect, createMaterial); // any logged-in user can create
router.put("/:id", protect, updateMaterial); // creator or admin can update
router.delete("/:id", protect, deleteMaterial); // creator or admin can delete

export default router;
