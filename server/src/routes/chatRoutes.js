import express from "express";
import { getProjectMessages, sendMessage } from "../controller/chatController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.get("/", getProjectMessages);
router.post("/", sendMessage);

export default router;
