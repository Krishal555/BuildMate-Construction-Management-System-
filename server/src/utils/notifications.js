import Notification from "../models/Notification.js";
import { emitToUser } from "./socket.js";

/**
 * Send notifications to multiple users (Socket.io integrated)
 */
export const notifyUsers = async (
  userIds,
  title,
  body,
  type = "INFO",
  options = {}
) => {
  try {
    const {
      metadata = {},
      event = "GENERAL",
      projectId = null,
      senderId = null
    } = options;

    const validIds = userIds.filter(Boolean);
    const uniqueIds = [...new Set(validIds.map(id => id.toString()))];

    if (!uniqueIds.length) return;

    const notifications = uniqueIds.map(userId => ({
      userId,
      title,
      body,
      type,
      event,
      projectId,
      senderId,
      metadata,
      read: false,
      createdAt: new Date()
    }));

    // Save to database
    const savedNotifications = await Notification.insertMany(notifications, { ordered: false });

    // Emit real-time socket events for each user
    savedNotifications.forEach(notif => {
      emitToUser(notif.userId, "notification", notif);
    });

  } catch (err) {
    console.error("❌ Failed to send notifications:", err);
  }
};