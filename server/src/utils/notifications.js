import Notification from "../models/Notification.js";

// Notifies users (deduplicated)
export const notifyUsers = async (userIds, title, body, type = "info") => {
  try {
    const validIds = userIds.filter(id => id); // Remove null/undefined
    const uniqueIds = [...new Set(validIds.map(id => id.toString()))];

    if (uniqueIds.length === 0) return;

    const notifications = uniqueIds.map(userId => ({
      userId,
      title,
      body,
      type
    }));

    await Notification.insertMany(notifications);
  } catch (err) {
    console.error("Failed to send notifications:", err);
  }
};
