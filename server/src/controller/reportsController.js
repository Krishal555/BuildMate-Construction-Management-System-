import Project from "../models/Project.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";

// Fetch all report data based on user role
export const getReports = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    // Get projects where user is owner OR client OR PM OR engineer
    const userRoleFilter = {
      $or: [
        { user: userId },
        { clients: userId },
        { projectManager: userId },
        { engineers: userId }
      ]
    };
    const userProjects = await Project.find(userRoleFilter).select("_id");
    const userProjectIds = userProjects.map(p => p._id);

    // Filters based on Role
    const projectFilter = role === "admin" ? {} : userRoleFilter;
    const logsFilter = role === "admin" ? {} : { project: { $in: userProjectIds } };
    const prFilter = role === "admin"
      ? {}
      : {
        $or: [
          { requesterId: userId },
          { supplierId: userId },
          { projectId: { $in: userProjectIds } }
        ]
      };

    // 1. Site Reports (Daily Material Logs)
    const siteReports = await DailyMaterialLog.find(logsFilter)
      .populate("project", "title clients")
      .sort({ date: -1 });

    // 2. Bill Reports (Project level cost overview)
    const billReports = await Project.find(projectFilter)
      .select("title budget status materialCost laborCost equipmentCost totalCost createdAt clients")
      .sort({ createdAt: -1 });

    // 3. Payment Reports (Paid/Pending Payments)
    const paymentReports = await PurchaseRequest.find({ ...prFilter, paymentStatus: { $ne: "Unpaid" } })
      .populate("projectId", "title clients")
      .populate("requesterId", "name")
      .populate("supplierId", "name")
      .sort({ createdAt: -1 });

    // 4. Purchase Reports (All Purchase Requests)
    const purchaseReports = await PurchaseRequest.find(prFilter)
      .populate("projectId", "title clients")
      .populate("requesterId", "name")
      .populate("supplierId", "name")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        siteReports,
        billReports,
        paymentReports,
        purchaseReports
      }
    });

  } catch (error) {
    console.error("Error fetching reports:", error);
    res.status(500).json({ success: false, message: "Error loading reports" });
  }
};
