import ProjectMember from "../models/ProjectMember.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLogs.js";

export const BLOCKED_STATUSES = ["Pending", "pending", "rejected", "Rejected", "removed", "expired", "cancelled"];
export const ACCEPTED_STATUS = "Accepted";

/**
 * Check if a user has accepted membership for a project.
 */
export const isAcceptedMember = async (userId, projectId) => {
  try {
    const membership = await ProjectMember.findOne({
      userId,
      projectId,
      status: ACCEPTED_STATUS,
    }).select("_id").lean();
    return !!membership;
  } catch {
    return false;
  }
};

/**
 * Check if a user has any of the blocked statuses for a project.
 */
export const hasBlockedStatus = async (userId, projectId) => {
  try {
    const membership = await ProjectMember.findOne({
      userId,
      projectId,
      status: { $in: BLOCKED_STATUSES },
    }).select("_id").lean();
    return !!membership;
  } catch {
    return false;
  }
};

/**
 * Get user's membership status for a project.
 */
export const getMembershipStatus = async (userId, projectId) => {
  try {
    const membership = await ProjectMember.findOne({ userId, projectId })
      .select("status roleInProject")
      .lean();
    return membership || null;
  } catch {
    return null;
  }
};

/**
 * Middleware: validates that the user has accepted membership.
 * Must be used after projectAccess middleware sets req.params.id/projectId.
 */
export const requireAcceptedMembership = async (req, res, next) => {
  try {
    const projectId = req.params?.projectId || req.params?.id || req.body?.projectId || req.query?.projectId;
    if (!projectId) {
      return res.status(400).json({ success: false, message: "Project ID is required." });
    }

    if (req.user?.role === "admin" || req.user?.role === "ADMIN") {
      return next();
    }

    const member = await ProjectMember.findOne({
      userId: req.user._id || req.user.userId,
      projectId,
      status: ACCEPTED_STATUS,
    }).select("_id").lean();

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not have active membership for this project.",
      });
    }

    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Membership validation failed.",
      error: err.message,
    });
  }
};

/**
 * Middleware: validates client role is read-only.
 */
export const requireClientReadOnly = (req, res, next) => {
  const effectiveRole = req.user?.activeMode || req.user?.role;
  if (effectiveRole === "client" && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Client role is read-only and cannot perform this action.",
    });
  }
  next();
};

/**
 * Validate notification recipients — filters to only accepted members.
 */
export const filterAcceptedRecipients = async (userIds, projectId) => {
  if (!userIds?.length || !projectId) return [];

  const members = await ProjectMember.find({
    projectId,
    userId: { $in: userIds },
    status: ACCEPTED_STATUS,
  }).select("userId").lean();

  const acceptedIds = new Set(members.map((m) => m.userId.toString()));
  return userIds.filter((id) => acceptedIds.has(id.toString()));
};

/**
 * Validate that all recipients in a notification creation are accepted members.
 * Used by the notification system before creating notifications.
 */
export const validateNotificationEligibility = async (recipientIds, projectId) => {
  if (!projectId) return { eligible: recipientIds, blocked: [] };
  if (!recipientIds?.length) return { eligible: [], blocked: [] };

  const members = await ProjectMember.find({
    projectId,
    userId: { $in: recipientIds },
    status: ACCEPTED_STATUS,
  }).select("userId").lean();

  const acceptedIds = new Set(members.map((m) => m.userId.toString()));

  const eligible = recipientIds.filter((id) => acceptedIds.has(id.toString()));
  const blocked = recipientIds.filter((id) => !acceptedIds.has(id.toString()));

  return { eligible, blocked };
};

/**
 * Create audit log entry.
 */
export const createAuditLog = async ({
  userId,
  action,
  targetUserId = null,
  targetId = null,
  projectId = null,
  details = "",
  ipAddress = null,
  metadata = {},
}) => {
  try {
    await AuditLog.create({
      userId,
      action,
      targetUserId,
      targetId,
      projectId,
      details,
      ipAddress,
      metadata,
    });
  } catch (err) {
    console.error("Audit log creation failed:", err);
  }
};

/**
 * Audit actions enum for consistent logging.
 */
export const AuditActions = {
  INVITATION_SENT: "Invitation Sent",
  INVITATION_ACCEPTED: "Invitation Accepted",
  INVITATION_REJECTED: "Invitation Rejected",
  MEMBER_REMOVED: "Member Removed",
  ROLE_CHANGED: "Role Changed",
  PROJECT_ACCESS_GRANTED: "Project Access Granted",
  PROJECT_ACCESS_REVOKED: "Project Access Revoked",
  PROJECT_CREATED: "Project Created",
  PROJECT_DELETED: "Project Deleted",
};

export default {
  isAcceptedMember,
  hasBlockedStatus,
  getMembershipStatus,
  requireAcceptedMembership,
  requireClientReadOnly,
  filterAcceptedRecipients,
  validateNotificationEligibility,
  createAuditLog,
  AuditActions,
  BLOCKED_STATUSES,
  ACCEPTED_STATUS,
};
