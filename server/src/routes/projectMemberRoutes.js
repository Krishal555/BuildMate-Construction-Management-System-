import express from "express";
import { inviteToProject } from "../controller/projectMemberController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireClientReadOnly } from "../utils/membershipValidator.js";
import { requireContractorOrEngineer, requireAssignedProject } from "../middleware/rbac.js";

const router = express.Router();

// POST /api/project-members/invite - Invite user to project
router.post("/invite", protect, requireClientReadOnly, requireContractorOrEngineer, requireAssignedProject, inviteToProject);

export default router;
