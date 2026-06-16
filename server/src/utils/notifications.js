import Notification from "../models/Notification.js";
import ProjectMember from "../models/ProjectMember.js";
import { emitToUser } from "./socket.js";

const ACCEPTED_STATUS = "Accepted";

/**
 * Filter recipient IDs to only those with accepted project membership.
 */
const filterAccepted = async (userIds, projectId) => {
  if (!projectId || !userIds?.length) return userIds;
  const members = await ProjectMember.find({
    projectId,
    userId: { $in: userIds },
    status: ACCEPTED_STATUS,
  }).select("userId").lean();
  const acceptedIds = new Set(members.map((m) => m.userId.toString()));
  return userIds.filter((id) => acceptedIds.has(id.toString()));
};

/**
 * Send notifications to multiple users (Socket.io integrated)
 * Enforces project membership validation — only accepted members receive notifications.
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

    // Filter to only accepted project members when projectId is present
    let eligibleIds = uniqueIds;
    if (projectId) {
      eligibleIds = await filterAccepted(uniqueIds, projectId);
    }

    if (!eligibleIds.length && !targetRoles.length) return;

    const notifications = eligibleIds.map(userId => ({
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
    console.error("Failed to send notifications:", err);
  }
};