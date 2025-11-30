// controller/statsController.js
import { getUserStats as fetchStats } from "../../../client/src/services/statsService.js";

export const getUserStats = async (req, res) => {
  try {
    const userId = req.user._id; // assuming `protect` middleware sets req.user
    const stats = await fetchStats(userId);
    res.json(stats);
  } catch (error) {
    console.error("Stats error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
};