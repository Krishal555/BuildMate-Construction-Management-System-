import express from "express";
import { getNotifications, markAsRead, markSingleRead, clearNotifications, deleteNotification } from "../controller/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getNotifications);
router.put("/mark-read", protect, markAsRead);
router.put("/:id/mark-read", protect, markSingleRead);
router.put("/:id/read", protect, markSingleRead);
router.put("/:id/archive", protect, markSingleRead);
router.delete("/clear", protect, clearNotifications);
router.delete("/:id", protect, deleteNotification);

export default router;
