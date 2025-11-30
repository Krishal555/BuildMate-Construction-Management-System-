import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js"; 
import { getUserStats } from "../controller/dashboardController.js"; 

const router = express.Router();

// ================================
// GET /api/dashboard/stats
// Returns dashboard summary stats
// Protected route
// ================================
router.get("/stats", protect, async (req, res) => {
  try {
    const userId = req.user.userId; // extracted from JWT
    const stats = await getUserStats(userId);

    res.status(200).json({
      success: true,
      ...stats, // { projects, materials, suppliers, purchaseRequests }
    });
  } catch (err) {
    console.error("Dashboard stats error:", err.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard stats.",
    });
  }
});

// ================================
// Optional: Separate endpoints for each resource
// ================================
router.get("/projects", protect, async (req, res) => {
  try {
    const userId = req.user.userId;
    const projects = await getUserStats(userId).then(data => data.projects);
    res.json({ success: true, projects });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch projects." });
  }
});

router.get("/materials", protect, async (req, res) => {
  try {
    const userId = req.user.userId;
    const materials = await getUserStats(userId).then(data => data.materials);
    res.json({ success: true, materials });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch materials." });
  }
});

router.get("/suppliers", protect, async (req, res) => {
  try {
    const userId = req.user.userId;
    const suppliers = await getUserStats(userId).then(data => data.suppliers);
    res.json({ success: true, suppliers });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch suppliers." });
  }
});

router.get("/requests", protect, async (req, res) => {
  try {
    const userId = req.user.userId;
    const purchaseRequests = await getUserStats(userId).then(data => data.purchaseRequests);
    res.json({ success: true, purchaseRequests });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch purchase requests." });
  }
});

export default router;
