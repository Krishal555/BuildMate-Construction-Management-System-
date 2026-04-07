import Notification from "../models/Notification.js";

/**
 * Send notifications to multiple users (production-ready)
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
      event = "GENERAL", // e.g. BLUEPRINT_UPLOAD, BLUEPRINT_DELETE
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

    await Notification.insertMany(notifications, { ordered: false });

  } catch (err) {
    console.error("❌ Failed to send notifications:", err);
  }
};