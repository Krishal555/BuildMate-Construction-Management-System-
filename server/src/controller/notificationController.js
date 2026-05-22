import Notification from "../models/Notification.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import User from "../models/User.js";
import Project from "../models/Project.js";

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

