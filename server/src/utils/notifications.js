import Notification from "../models/Notification.js";
import { emitToUser } from "./socket.js";

/**
 * Send notifications to multiple users (Socket.io integrated)
 */
export const notifyUsers = async (
  userIds,
  title,
  body,
  type = "info",
  options = {}
) => {
  try {
    const {
      metadata = {},
      event = "GENERAL",
      projectId = null,
      senderId = null,
      priority = "medium",
      targetRoles = []
    } = options;

    const normalizedType = String(type || "info").toLowerCase();
    const allowedTypes = [
      "info", "success", "warning", "error",
      "request", "task", "financial",
      "verification_request", "verification_success", "verification_failure"
    ];
    const finalType = allowedTypes.includes(normalizedType) ? normalizedType : "info";

    const validIds = userIds.filter(Boolean);
    const uniqueIds = [...new Set(validIds.map(id => id.toString()))];

    if (!uniqueIds.length && !targetRoles.length) return;

    const notifications = uniqueIds.map(userId => ({
      userId,
      title,
      body,
      type: finalType,
      priority,
      event,
      projectId,
      senderId,
      metadata,
      targetRoles,
      read: false,
      createdAt: new Date()
    }));

    if (notifications.length) {
      const savedNotifications = await Notification.insertMany(notifications, { ordered: false });
      savedNotifications.forEach(notif => {
        emitToUser(notif.userId, "notification", notif);
      });
    }

  } catch (err) {
    console.error("❌ Failed to send notifications:", err);
  }
};