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

// --- Sub-resource: Materials ---
import {
  getProjectMaterials,
  addMaterialToProject,
  updateProjectMaterial,
  removeMaterialFromProject
} from "../controller/projectController.js";

router.get("/:projectId/materials", protect, getProjectMaterials);
router.post("/:projectId/materials", protect, addMaterialToProject);
router.put("/:projectId/materials/:materialId", protect, updateProjectMaterial);
router.delete("/:projectId/materials/:materialId", protect, removeMaterialFromProject);

export default router;
