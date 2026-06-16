import Project from "../models/Project.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";

// Fetch all report data based on user role
export const getReports = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    // Get projects where user is owner OR client OR PM OR engineer
    const userRoleFilter = {
      $or: [
        { user: userId },
        { clients: userId },
        { engineers: userId },
        { assignedContractors: userId }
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

    const [
      siteReports, billReports, paymentReports, purchaseReports,
      totalSiteReports, totalBillReports, totalPaymentReports, totalPurchaseReports
    ] = await Promise.all([
      DailyMaterialLog.find(logsFilter)
        .populate("project", "title clients")
        .sort({ date: -1 })
        .skip(skip).limit(limit),
      Project.find(projectFilter)
        .select("title budget status materialCost laborCost equipmentCost totalCost createdAt clients")
        .sort({ createdAt: -1 })
        .skip(skip).limit(limit),
      PurchaseRequest.find({ ...prFilter, paymentStatus: { $ne: "Unpaid" } })
        .populate("projectId", "title clients")
        .populate("requesterId", "name")
        .populate("supplierId", "name")
        .sort({ createdAt: -1 })
        .skip(skip).limit(limit),
      PurchaseRequest.find(prFilter)
        .populate("projectId", "title clients")
        .populate("requesterId", "name")
        .populate("supplierId", "name")
        .sort({ createdAt: -1 })
        .skip(skip).limit(limit),
      DailyMaterialLog.countDocuments(logsFilter),
      Project.countDocuments(projectFilter),
      PurchaseRequest.countDocuments({ ...prFilter, paymentStatus: { $ne: "Unpaid" } }),
      PurchaseRequest.countDocuments(prFilter)
    ]);

    res.json({
      success: true,
      data: {
        siteReports,
        billReports,
        paymentReports,
        purchaseReports
      },
      pagination: {
        page,
        limit,
        totals: {
          siteReports: totalSiteReports,
          billReports: totalBillReports,
          paymentReports: totalPaymentReports,
          purchaseReports: totalPurchaseReports
        }
      }
    });

  } catch (error) {
    console.error("Error fetching reports:", error);
    res.status(500).json({ success: false, message: "Error loading reports" });
  }
};
