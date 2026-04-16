import DailyMaterialLog from "../models/DailyMaterialLog.js";
import Project from "../models/Project.js";
import Material from "../models/Material.js";
import { notifyUsers } from "../utils/notifications.js";

// @route   POST /api/daily-logs
// @desc    Create a new daily material log
export const createDailyLog = async (req, res) => {
    try {
        const { projectId, date, materials, proofImage, notes } = req.body;

        if (!projectId) {
            return res.status(400).json({ success: false, message: "Project ID is required" });
        }

        // Validate project
        const project = await Project.findById(projectId);
        if (!project) {
            return res.status(404).json({ success: false, message: "Project not found" });
        }

        const newLog = new DailyMaterialLog({
            project: projectId,
            user: req.user?._id, // Assumes authMiddleware attaches req.user
            date: date || Date.now(),
            materials: materials || [],
            proofImage,
            notes,
        });

        await newLog.save();
        
        // --- SYNC TO MATERIAL TRACKER ---
        // Increment the 'used' field for each material in the tracker
        if (materials && materials.length > 0) {
            for (const item of materials) {
                if (item.materialName && item.usedQuantity) {
                    await Material.findOneAndUpdate(
                        { projectId: projectId, name: item.materialName },
                        { $inc: { used: Number(item.usedQuantity) } }
                    );
                }
            }
        }

        // Notify Clients about new progress log
        if (project.clients && project.clients.length > 0) {
            await notifyUsers(
                project.clients,
                "New Site Progress Update",
                `A new daily material log has been posted for "${project.title}" by ${req.user.name}. Please review and provide feedback.`,
                "info"
            );
        }

        res.status(201).json({ success: true, message: "Daily material log created successfully", log: newLog });
    } catch (error) {
        console.error("Error creating daily log:", error);
        res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
};

// @route   GET /api/daily-logs/project/:projectId
// @desc    Get daily logs for a project
export const getDailyLogs = async (req, res) => {
    try {
        const { projectId } = req.params;

        // we also populate user to show who recorded it
        const logs = await DailyMaterialLog.find({ project: projectId })
            .populate("user", "name email")
            .sort({ date: -1 });

        res.status(200).json({ success: true, data: logs });
    } catch (error) {
        console.error("Error fetching daily logs:", error);
        res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
};

// @route   POST /api/daily-logs/:logId/feedback
// @desc    Add client feedback to a log
export const addLogFeedback = async (req, res) => {
    try {
        const { logId } = req.params;
        const { feedback, rating } = req.body;

        const log = await DailyMaterialLog.findById(logId).populate("project");
        if (!log) return res.status(404).json({ success: false, message: "Log not found" });

        // Only project clients can evaluation
        const isClient = Array.isArray(log.project.clients) && log.project.clients.some(c => c.toString() === req.user._id.toString());
        
        if (!isClient && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Only the project client can provide feedback" });
        }

        log.feedback = feedback;
        log.rating = rating;
        await log.save();

        // Notify Log Creator about feedback
        if (log.user) {
            await notifyUsers(
                [log.user],
                "Client Feedback Received",
                `The client for "${log.project.title}" has provided feedback on your site log from ${new Date(log.date).toLocaleDateString()}.`,
                "success"
            );
        }

        res.json({ success: true, data: log });
    } catch (error) {
        console.error("Feedback Error:", error);
        res.status(500).json({ success: false, message: "Error adding feedback" });
    }
};
