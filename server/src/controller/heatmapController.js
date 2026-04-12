import PurchaseRequest from "../models/PurchaseRequest.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";
import Project from "../models/Project.js";
import mongoose from "mongoose";

export const getActivityHeatmap = async (req, res) => {
  try {
    const { projectId } = req.params;
    
    // Get activity from current year
    const startOfYear = new Date(new Date().getFullYear(), 0, 1);
    
    const prActivity = await PurchaseRequest.aggregate([
      { 
        $match: { 
          projectId: new mongoose.Types.ObjectId(projectId),
          createdAt: { $gte: startOfYear }
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 }
        }
      }
    ]);

    const logActivity = await DailyMaterialLog.aggregate([
      { 
        $match: { 
          projectId: new mongoose.Types.ObjectId(projectId),
          date: { $gte: startOfYear }
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          count: { $sum: 1 }
        }
      }
    ]);

    // Merge activities
    const activityMap = {};
    
    prActivity.forEach(item => {
      activityMap[item._id] = (activityMap[item._id] || 0) + item.count;
    });
    
    logActivity.forEach(item => {
      activityMap[item._id] = (activityMap[item._id] || 0) + item.count;
    });

    const result = Object.keys(activityMap).map(date => ({
      date,
      count: activityMap[date]
    }));

    res.json({ success: true, data: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error fetching heatmap data" });
  }
};
