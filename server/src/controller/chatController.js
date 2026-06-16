import Message from "../models/Message.js";
import Project from "../models/Project.js";
import { getIO } from "../utils/socket.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";

export const getProjectMessages = async (req, res) => {
  try {
    const { projectId } = req.params;
    const messages = await Message.find({ projectId })
      .populate("sender", "name role")
      .sort({ createdAt: 1 });
    res.json({ success: true, data: messages });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch messages" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { text, attachments } = req.body;

    const message = await Message.create({
      projectId,
      sender: req.user._id,
      text,
      attachments
    });

    const populated = await Message.findById(message._id).populate("sender", "name role");
    const project = await Project.findById(projectId).select("title");

    // 1. Real-time emit to active chat room
    const io = getIO();
    io.to(projectId.toString()).emit("new_message", populated);

    // 2. Persistent notification for team awareness
    const recipients = await getProjectTeamIds(projectId, req.user._id);
    if (recipients.length > 0) {
      await notifyUsers(
        recipients,
        `New Message: ${project?.title || 'Project'}`,
        `${req.user.name}: ${text?.substring(0, 50)}${text?.length > 50 ? '...' : ''}`,
        "info",
        { projectId, event: "CHAT_MESSAGE", senderId: req.user._id }
      );
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to send message" });
  }
};
