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
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";

const router = express.Router();

// ============================================================
// STATIC ROUTES — must come BEFORE any /:id wildcard routes
// ============================================================

// GET all user projects
router.get("/", protect, getProjects);

// Create project
router.post("/", protect, requirePermission("project:create"), createProject);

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
router.get("/:id", protect, projectAccess, getProjectById);

// Update project
router.put("/:id", protect, isVerified, projectAccess, requirePermission("project:update"), updateProject);

// Upload Blueprints
router.post("/:id/blueprints", protect, isVerified, projectAccess, requirePermission("project:document"), uploadBlueprint);
router.put("/:id/blueprints/:blueprintId", protect, isVerified, projectAccess, requirePermission("project:document"), updateBlueprint);
router.delete("/:id/blueprints/:blueprintId", protect, isVerified, projectAccess, requirePermission("project:document"), deleteBlueprint);

// Invite stakeholder
router.post("/:id/invite", protect, isVerified, projectAccess, requirePermission("project:invite"), inviteStakeholder);

// Delete project
router.delete("/:id", protect, isVerified, projectAccess, deleteProject);

// Sub-resource: Materials
router.get("/:projectId/materials", protect, projectAccess, getProjectMaterials);
router.post("/:projectId/materials", protect, isVerified, projectAccess, requirePermission("project:procurement"), addMaterialToProject);
router.put("/:projectId/materials/:materialId", protect, isVerified, projectAccess, requirePermission("project:procurement"), updateProjectMaterial);
router.delete("/:projectId/materials/:materialId", protect, isVerified, projectAccess, requirePermission("project:procurement"), removeMaterialFromProject);

// Analytics
router.get("/:projectId/heatmap", protect, projectAccess, getActivityHeatmap);

export default router;
