import AuditLog from "../models/AuditLogs.js";

export const logActivity = async (userId, action, details) => {
    try {
        await AuditLog.create({
            userId,
            action,
            details
        });
    } catch (err) {
        console.error("Failed to log activity:", err);
    }
};
