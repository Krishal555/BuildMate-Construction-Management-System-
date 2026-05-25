import express from "express";
import { inviteToProject } from "../controller/projectMemberController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// POST /api/project-members/invite - Invite user to project
router.post("/invite", protect, inviteToProject);

export default router;
