import User from "../models/User.js";
import Role from "../models/Role.js";
import AuditLogs from "../models/AuditLogs.js";

export const getAllUsers = async (req, res) => {
  try {
    const { search, role, isActive, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === "true";

    const users = await User.find(query)
      .populate("customRole")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
      error: err.message,
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate("customRole")
      .select("-passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user",
      error: err.message,
    });
  }
};

export const activateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.isActive = true;
    await user.save();

    await AuditLogs.create({
      userId: req.user._id,
      action: "USER_ACTIVATED",
      targetUserId: user._id,
      details: {
        email: user.email,
        name: user.name,
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "User activated successfully",
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to activate user",
      error: err.message,
    });
  }
};

export const deactivateUser = async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.isActive = false;
    await user.save();

    await AuditLogs.create({
      userId: req.user._id,
      action: "USER_DEACTIVATED",
      targetUserId: user._id,
      details: {
        email: user.email,
        name: user.name,
        reason: reason || "No reason provided",
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "User deactivated successfully",
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to deactivate user",
      error: err.message,
    });
  }
};

export const assignRoleToUser = async (req, res) => {
  try {
    const { roleId } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    user.customRole = roleId;
    await user.save();
    await user.populate("customRole");

    await AuditLogs.create({
      userId: req.user._id,
      action: "ROLE_ASSIGNED",
      targetUserId: user._id,
      details: {
        email: user.email,
        roleName: role.displayName,
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Role assigned successfully",
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to assign role",
      error: err.message,
    });
  }
};

export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ["client", "project_manager", "engineer", "supplier", "contractor", "admin", "admin"];

    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();
    await user.populate("customRole");

    await AuditLogs.create({
      userId: req.user._id,
      action: "USER_ROLE_UPDATED",
      targetUserId: user._id,
      details: {
        email: user.email,
        oldRole,
        newRole: role,
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "User role updated successfully",
      user,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update user role",
      error: err.message,
    });
  }
};

export const getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const inactiveUsers = await User.countDocuments({ isActive: false });

    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        usersByRole,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user stats",
      error: err.message,
    });
  }
};
