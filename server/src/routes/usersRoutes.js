import express from "express";
import User from "../models/User.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";

const router = express.Router();

// GET /api/users — list users with optional role filter, search, and pagination
router.get("/", protect, async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true };

    if (role) {
      // Accept comma-separated role list, e.g., "engineer,client"
      const roles = role.split(",").map((r) => r.trim()).filter(Boolean);
      if (roles.length === 1) {
        filter.role = roles[0];
      } else if (roles.length > 1) {
        filter.role = { $in: roles };
      }
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    // Allow limit up to 1000 for fetching all users; fallback to 20 if not specified
    const limitNum = Math.min(1000, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("_id name email role profilePicture company verified")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      total,
      page: pageNum,
      limit: limitNum,
      hasMore: skip + users.length < total,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// GET /api/users/engineers — fetch users with engineer-like roles
router.get("/engineers", protect, async (req, res) => {
  try {
    const engineerRoles = [
      "engineer",
      "project_manager",
      "projectmanager",
      "manager",
      "site_engineer",
      "supervisor",
    ];
    const users = await User.find({ role: { $in: engineerRoles }, isActive: true })
      .select("_id name email role profilePicture company verified")
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// GET /api/users/clients — fetch client users
router.get("/clients", protect, async (req, res) => {
  try {
    const users = await User.find({ role: "client", isActive: true })
      .select("_id name email role profilePicture company verified")
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// GET /api/users/:id — single user
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// DELETE /api/users/:id — admin only
router.delete("/:id", protect, requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

export default router;
