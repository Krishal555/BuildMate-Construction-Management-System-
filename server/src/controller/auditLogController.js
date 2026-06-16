import AuditLog from "../models/AuditLogs.js";

export const getAuditLogs = async (req, res) => {
    try {
        const { page = 1, limit = 20, search, action } = req.query;
        const skip = (page - 1) * limit;

        let query = {};
        if (action) query.action = action;
        if (search) {
            // Search in action and details string
            query.$or = [
                { action: { $regex: search, $options: "i" } },
                { details: { $regex: search, $options: "i" } }
            ];
        }

        const logs = await AuditLog.find(query)
            .populate("userId", "name email role")
            .populate("targetUserId", "name email")
            .sort({ createdAt: -1 })
            .skip(Number(skip))
            .limit(Number(limit));

        const total = await AuditLog.countDocuments(query);

        res.json({
            success: true,
            logs,
            pagination: {
                total,
                page: Number(page),
                limit: Number(limit),
                pages: Math.ceil(total / limit),
            }
        });
    } catch (err) {
        console.error("Audit Logs Error:", err);
        res.status(500).json({ success: false, message: "Failed to fetch audit logs", error: err.message });
    }
};

export const deleteAuditLog = async (req, res) => {
    try {
        const log = await AuditLog.findByIdAndDelete(req.params.id);
        if (!log) return res.status(404).json({ success: false, message: "Log not found" });
        res.json({ success: true, message: "Log deleted" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Failed to delete log" });
    }
};
