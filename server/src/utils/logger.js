import AuditLog from "../models/AuditLogs.js";

export const logActivity = async (userId, action, details = "", extra = {}) => {
    try {
        await AuditLog.create({
            userId,
            action,
            details,
            targetUserId: extra.targetUserId || null,
            targetId: extra.targetId || null,
            projectId: extra.projectId || null,
            ipAddress: extra.ipAddress || null,
            metadata: extra.metadata || {},
        });
    } catch (err) {
        console.error("Failed to log activity:", err);
    }
};
