import express from "express";
const router = express.Router();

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
  updateBlueprint,
  inviteCollaboratorNew,
  acceptInvitationNew,
  rejectInvitationNew,
  removeCollaborator,
  getCollaborators,
} from "../controller/projectController.js";
import { getActivityHeatmap } from "../controller/heatmapController.js";
import { protect, isVerified } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireAdmin, requireAssignedProject } from "../middleware/rbac.js";
import { requireClientReadOnly } from "../utils/membershipValidator.js";
import { authorize } from "../utils/permissions.js";
import {
  createProjectValidator,
  updateProjectValidator,
  inviteCollaboratorValidator,
  projectIdValidator,
  projectQueryValidator,
} from "../middleware/validators/index.js";
import { validate } from "../middleware/validators/index.js";

// STATIC ROUTES
router.get("/", protect, projectQueryValidator, validate, getProjects);
router.post("/", protect, requireAdmin, createProjectValidator, validate, createProject);

router.get("/invitations/me", protect, getUserInvitations);
router.post("/invitations/:id/respond", protect, respondToInvitation);
router.get("/invitation/:token", checkInvitation);

router.post("/join/project", protect, acceptProjectInvitation);
router.post("/join/token", protect, joinProjectByToken);

// WILDCARD /:id ROUTES
router.get("/:id", protect, projectIdValidator, validate, projectAccess, getProjectById);
router.post("/:id/invitations/:inviteId/accept", protect, acceptInvitationNew);
router.post("/:id/invitations/:inviteId/reject", protect, rejectInvitationNew);

router.put("/:id", protect, isVerified, requireClientReadOnly, updateProjectValidator, validate, projectAccess, requireAssignedProject, authorize("project:update"), updateProject);

router.post("/:id/blueprints", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("project:update"), uploadBlueprint);
router.put("/:id/blueprints/:blueprintId", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("project:update"), updateBlueprint);
router.delete("/:id/blueprints/:blueprintId", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("project:update"), deleteBlueprint);

router.get("/:id/collaborators", protect, projectAccess, requireAssignedProject, getCollaborators);
router.post("/:id/invite", protect, isVerified, requireClientReadOnly, inviteCollaboratorValidator, validate, projectAccess, requireAssignedProject, authorize("project:invite"), inviteCollaboratorNew);
router.post("/:id/invitations", protect, isVerified, requireClientReadOnly, inviteCollaboratorValidator, validate, projectAccess, requireAssignedProject, authorize("project:invite"), inviteCollaboratorNew);
router.delete("/:id/collaborators/:userId", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("project:invite"), removeCollaborator);

router.delete("/:id", protect, isVerified, requireClientReadOnly, projectIdValidator, validate, projectAccess, requireAssignedProject, authorize("project:delete"), deleteProject);

router.get("/:projectId/materials", protect, projectIdValidator, validate, projectAccess, requireAssignedProject, authorize("material:read"), getProjectMaterials);
router.post("/:projectId/materials", protect, isVerified, requireClientReadOnly, projectIdValidator, validate, projectAccess, requireAssignedProject, authorize("material:write"), addMaterialToProject);
router.put("/:projectId/materials/:materialId", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("material:write"), updateProjectMaterial);
router.delete("/:projectId/materials/:materialId", protect, isVerified, requireClientReadOnly, projectAccess, requireAssignedProject, authorize("material:write"), removeMaterialFromProject);

router.get("/:projectId/heatmap", protect, projectIdValidator, validate, projectAccess, getActivityHeatmap);

export default router;
