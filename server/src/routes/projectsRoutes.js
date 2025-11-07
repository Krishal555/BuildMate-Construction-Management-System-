import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getProjects, getProjectById, createProject, updateProject, deleteProject } from "../controller/projectController.js";

const router = express.Router();

router.get("/", protect, getProjects);
router.get("/:id", protect, getProjectById);
router.post("/", protect, authorize("admin","owner"), createProject);
router.put("/:id", protect, authorize("admin","owner","contractor"), updateProject);
router.delete("/:id", protect, authorize("admin"), deleteProject);

export default router;
