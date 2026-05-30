import Notification from "../models/Notification.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import { buildProjectMembershipQuery } from "../middleware/projectAccessMiddleware.js";

export const getNotifications = async (req, res) => {
  try {
    const query = {
      $or: [
        { userId: req.user._id },
        { targetRoles: req.user.role }
      ]
    };

    const notifications = await Notification.find(query)
      .populate("senderId", "name profilePicture")
      .sort({ createdAt: -1 })
      .limit(100);

    // Filter out notifications for projects where user is no longer an accepted member
    const projectNotifications = notifications.filter(n => n.projectId);
    const nonProjectNotifications = notifications.filter(n => !n.projectId);

    if (projectNotifications.length > 0) {
      const projectIds = [...new Set(projectNotifications.map(n => n.projectId.toString()))];

      const acceptedProjects = await ProjectMember.find({
        userId: req.user._id,
        projectId: { $in: projectIds },
        status: "Accepted",
      }).select("projectId").lean();

      const acceptedProjectIds = new Set(acceptedProjects.map(m => m.projectId.toString()));

      // Also include projects where user is the owner
      const ownedProjects = await Project.find({
        $or: [
          { owner: req.user._id },
          { user: req.user._id },
        ],
        _id: { $in: projectIds },
      }).select("_id").lean();

      ownedProjects.forEach(p => acceptedProjectIds.add(p._id.toString()));

      const filteredProjectNotifications = projectNotifications.filter(
        n => acceptedProjectIds.has(n.projectId.toString())
      );

      const combined = [...filteredProjectNotifications, ...nonProjectNotifications]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return res.json({ success: true, data: combined });
    }

    res.json({ success: true, data: notifications });
  } catch (err) {
    console.error("Error fetching notifications:", err);
    res.status(500).json({ success: false, message: "Failed to fetch notifications" });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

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

    // Mark Purchase Requests as read (only for accepted project memberships)
    const membershipQuery = await buildProjectMembershipQuery(req.user);
    const userProjects = await Project.find(membershipQuery).select("_id").lean();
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

export const markSingleRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { read } = req.body;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { read: read !== undefined ? read : true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    res.json({ success: true, data: notification });
  } catch (err) {
    console.error("Error updating single notification status:", err);
    res.status(500).json({ success: false, message: "Failed to update notification status" });
  }
};

export const clearNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ userId: req.user._id });
    res.json({ success: true, message: "All notifications cleared successfully" });
  } catch (err) {
    console.error("Error clearing notifications:", err);
    res.status(500).json({ success: false, message: "Failed to clear notifications" });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const notif = await Notification.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!notif) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    res.json({ success: true, message: "Notification deleted" });
  } catch (err) {
    console.error("Error deleting notification:", err);
    res.status(500).json({ success: false, message: "Failed to delete notification" });
  }
};
