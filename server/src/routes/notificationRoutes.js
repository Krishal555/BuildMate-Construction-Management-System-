import express from "express";
import { getNotifications, markAsRead, markSingleRead, clearNotifications } from "../controller/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getNotifications);
router.put("/mark-read", protect, markAsRead);
router.put("/:id/mark-read", protect, markSingleRead);
router.delete("/clear", protect, clearNotifications);

export default router;
