import express from "express";
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from "../controller/projectController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all user projects
router.get("/", protect, getProjects);

// Get project by ID
router.get("/:id", protect, getProjectById);

// Create project (all logged-in users)
router.post("/", protect, createProject);

// Update project
router.put("/:id", protect, updateProject);

// Delete project
router.delete("/:id", protect, deleteProject);

export default router;
