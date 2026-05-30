import express from "express";
import { getProjectMessages, sendMessage } from "../controller/chatController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";

const router = express.Router({ mergeParams: true });


router.use(protect, projectAccess);

router.get("/", requireAssignedProject, getProjectMessages);
router.post("/", requireAssignedProject, sendMessage);

export default router;
