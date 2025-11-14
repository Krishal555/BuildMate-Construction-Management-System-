// routes/dashboardRoutes.js
import express from "express";
const router = express.Router();

// Example: GET /api/dashboard/stats
router.get("/stats", (req, res) => {
  // Return example stats
  const stats = {
    projects: 12,
    materials: 45,
    suppliers: 8,
    purchaseRequests: 5,
  };

  res.json(stats);
});

export default router;
