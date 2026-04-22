import Notification from "../models/Notification.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import User from "../models/User.js";
import Project from "../models/Project.js";

export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .populate("senderId", "name profilePicture")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: notifications });
  } catch (err) {
    console.error("Error fetching notifications:", err);
    res.status(500).json({ success: false, message: "Failed to fetch notifications" });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Mark general notifications
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { read: true }
    );

    // Mark current Invitations as read
    await ProjectInvitation.updateMany(
      { email: user.email.toLowerCase(), isRead: false },
      { isRead: true }
    );

    // Mark Purchase Requests as read (involved projects or direct roles)
    const userRoleFilter = {
      $or: [
        { user: req.user._id },
        { clients: req.user._id },
        { projectManager: req.user._id },
        { engineers: req.user._id },
        { "materials.supplier": req.user._id }
      ]
    };
    const userProjects = await Project.find(userRoleFilter).select("_id");
    const userProjectIds = userProjects.map(p => p._id);

    await PurchaseRequest.updateMany(
      {
        $or: [
          { supplierId: req.user._id },
          { requesterId: req.user._id },
          { projectId: { $in: userProjectIds } }
        ],
        isRead: false
      },
      { isRead: true }
    );

    res.json({ success: true, message: "Notifications, invitations, and orders marked as read" });
  } catch (err) {
    console.error("Error marking all read:", err);
    res.status(500).json({ success: false, message: "Failed to update notification status" });
  }
};
