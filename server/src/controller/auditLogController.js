import AuditLog from "../models/AuditLogs.js";

export const getAuditLogs = async (req, res) => {
    try {
        const logs = await AuditLog.find()
            .populate("userId", "name email role")
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(logs);
    } catch (err) {
        res.status(500).json({ message: "Failed to fetch audit logs" });
    }
};

export const deleteAuditLog = async (req, res) => {
    try {
        const log = await AuditLog.findByIdAndDelete(req.params.id);
        if (!log) return res.status(404).json({ message: "Log not found" });
        res.json({ message: "Log deleted" });
    } catch (err) {
        res.status(500).json({ message: "Failed to delete log" });
    }
};
