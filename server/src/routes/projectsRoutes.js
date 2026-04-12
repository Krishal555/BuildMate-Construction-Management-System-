import express from "express";
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  inviteStakeholder,
  acceptProjectInvitation,
  checkInvitation,
  joinProjectByToken,
  getUserInvitations,
  respondToInvitation,
  uploadBlueprint,
  addMaterialToProject,
  getProjectMaterials,
  updateProjectMaterial,
  removeMaterialFromProject,
  deleteBlueprint,
  updateBlueprint
} from "../controller/projectController.js";
import { getActivityHeatmap } from "../controller/heatmapController.js";
import { protect, isVerified } from "../middleware/authMiddleware.js";

const router = express.Router();

// ============================================================
// STATIC ROUTES — must come BEFORE any /:id wildcard routes
// ============================================================

// GET all user projects
router.get("/", protect, getProjects);

// Create project
router.post("/", protect, isVerified, createProject);

// Invitations — defined BEFORE /:id to avoid wildcard capture
router.get("/invitations/me", protect, getUserInvitations);
router.post("/invitations/:id/respond", protect, respondToInvitation);

// Public invitation check by token (no auth required)
router.get("/invitation/:token", checkInvitation);

// Join project routes
router.post("/join/project", protect, acceptProjectInvitation);
router.post("/join/token", protect, joinProjectByToken);

// ============================================================
// WILDCARD /:id ROUTES — defined AFTER all static routes
// ============================================================

// Get project by ID
router.get("/:id", protect, getProjectById);

// Update project
router.put("/:id", protect, isVerified, updateProject);

// Upload Blueprints
router.post("/:id/blueprints", protect, isVerified, uploadBlueprint);
router.put("/:id/blueprints/:blueprintId", protect, isVerified, updateBlueprint);
router.delete("/:id/blueprints/:blueprintId", protect, isVerified, deleteBlueprint);

// Invite stakeholder
router.post("/:id/invite", protect, isVerified, inviteStakeholder);

// Delete project
router.delete("/:id", protect, isVerified, deleteProject);

// Sub-resource: Materials
router.get("/:projectId/materials", protect, getProjectMaterials);
router.post("/:projectId/materials", protect, isVerified, addMaterialToProject);
router.put("/:projectId/materials/:materialId", protect, isVerified, updateProjectMaterial);
router.delete("/:projectId/materials/:materialId", protect, isVerified, removeMaterialFromProject);

// Analytics
router.get("/:projectId/heatmap", protect, getActivityHeatmap);

export default router;
