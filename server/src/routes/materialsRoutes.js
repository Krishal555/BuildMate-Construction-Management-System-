import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getMaterials, createMaterial, updateMaterial, deleteMaterial } from "../controller/materialController.js";

const router = express.Router();

router.get("/", protect, getMaterials); // admin sees all, user sees own
router.post("/", protect, createMaterial); // any logged-in user can create
router.put("/:id", protect, updateMaterial); // creator or admin
router.delete("/:id", protect, deleteMaterial); // creator or admin

export default router;
