import Project from "../models/Project.js";
import Material from "../models/Material.js";
import User from "../models/User.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import Notification from "../models/Notification.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import mongoose from "mongoose";

export const getUserStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    // Fetch user details (need email for invitations)
    const activeUser = await User.findById(userId).select("email");
    if (!activeUser) return res.status(404).json({ message: "User context not found" });
    const userEmail = activeUser.email.toLowerCase();

    // Fetch accepted project IDs for invitations
    const acceptedInvites = await ProjectInvitation.find({
      email: userEmail,
      status: "Accepted"
    }).select("projectId").lean();
    const acceptedProjectIds = acceptedInvites.map(i => i.projectId);

    let projectFilter = {};
    if (role !== "admin") {
      const oid = new mongoose.Types.ObjectId(userId);
      projectFilter = {
        $or: [
          { user: oid },
          { clients: oid },
          { projectManager: oid },
          { engineers: oid },
          { assignedContractors: oid },
          { _id: { $in: acceptedProjectIds.map(id => new mongoose.Types.ObjectId(id)) } }
        ]
      };
    }

    // Role-aware Project filtering
    const userProjects = await Project.find(projectFilter).select("_id");
    const projectIds = userProjects.map(p => p._id);

    const prFilter = role === "admin"
      ? {}
      : {
        $or: [
          { requesterId: userId },
          { supplierId: userId },
          { projectId: { $in: projectIds } }
        ]
      };

    // Fetch counts and status breakdown in combined operations
    const [
      prStats,
      projectStatusBreakdown,
      materialCount,
      supplierCount,
      contractorCount,
      unreadInvitations,
      unreadNotifications,
      totalProjectCount
    ] = await Promise.all([
      // Purchase Request Stats
      PurchaseRequest.aggregate([
        { $match: prFilter },
        {
          $facet: {
            total: [{ $count: "count" }],
            pending: [{ $match: { status: "Pending", isRead: false } }, { $count: "count" }],
            paid: [{ $match: { paymentStatus: "Paid" } }, { $count: "count" }]
          }
        }
      ]),
      // Project Status Breakdown
      Project.aggregate([
        { $match: projectFilter },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),
      Material.countDocuments(role === "admin" ? {} : { userId: userId }),
      User.countDocuments({ role: "supplier" }),
      User.countDocuments({ role: "contractor" }),
      ProjectInvitation.countDocuments({ email: userEmail, isRead: false }),
      Notification.countDocuments({ userId: userId, read: false }),
      Project.countDocuments(projectFilter)
    ]);

    const purchaseRequests = prStats[0]?.total[0]?.count || 0;
    const pendingPurchaseRequests = prStats[0]?.pending[0]?.count || 0;
    const paidPurchaseRequests = prStats[0]?.paid[0]?.count || 0;

    const projects = totalProjectCount;
    const materials = materialCount;
    const suppliers = supplierCount;
    const contractors = contractorCount;

    const projectStatusMap = {
      "Planned": 0,
      "In Progress": 0,
      "Completed": 0,
      "On Hold": 0
    };
    projectStatusBreakdown.forEach(item => {
      if (projectStatusMap[item._id] !== undefined) {
        projectStatusMap[item._id] = item.count;
      }
    });

    const plannedProjects = projectStatusMap["Planned"];
    const ongoingProjects = projectStatusMap["In Progress"];
    const completedProjects = projectStatusMap["Completed"];
    const onHoldProjects = projectStatusMap["On Hold"];


    // Global Totals (All Time)
    let totalAllRevenue = 0;
    let totalAllExpenses = 0;

    // Finance Perspective
    const pmRevenue = await Project.aggregate([
      {
        $match: projectFilter
      },
      { $group: { _id: null, total: { $sum: "$budget" } } }
    ]);
    const pmExpenses = await PurchaseRequest.aggregate([
      { $match: { requesterId: new mongoose.Types.ObjectId(userId), status: "Approved" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);

    // Supplier perspective
    const supRevenue = await PurchaseRequest.aggregate([
      { $match: { supplierId: new mongoose.Types.ObjectId(userId), status: "Approved" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);

    if (role === 'supplier') {
      totalAllRevenue = supRevenue[0]?.total || 0;
      totalAllExpenses = 0;
    } else if (role === 'admin') {
      const globalRevenue = await Project.aggregate([{ $group: { _id: null, total: { $sum: "$budget" } } }]);
      const globalExpenses = await PurchaseRequest.aggregate([
        { $match: { status: "Approved" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ]);
      totalAllRevenue = globalRevenue[0]?.total || 0;
      totalAllExpenses = globalExpenses[0]?.total || 0;
    } else {
      totalAllRevenue = pmRevenue[0]?.total || 0;
      totalAllExpenses = pmExpenses[0]?.total || 0;
    }

    // Monthly aggregation (Last 6 months)
    const monthsArr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    const expenseMatch = {
      status: "Approved",
      createdAt: { $gte: sixMonthsAgo }
    };
    if (role !== "admin") {
      expenseMatch.requesterId = new mongoose.Types.ObjectId(userId);
    }

    const expenseMonthly = await PurchaseRequest.aggregate([
      {
        $match: expenseMatch
      },
      {
        $group: {
          _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
          total: { $sum: "$totalAmount" }
        }
      }
    ]);

    let revenueMonthly;
    if (role === 'supplier') {
      revenueMonthly = await PurchaseRequest.aggregate([
        {
          $match: {
            supplierId: new mongoose.Types.ObjectId(userId),
            status: "Approved",
            createdAt: { $gte: sixMonthsAgo }
          }
        },
        {
          $group: {
            _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
            total: { $sum: "$totalAmount" }
          }
        }
      ]);
    } else {
      const revenueMatch = {
        ...projectFilter,
        createdAt: { $gte: sixMonthsAgo }
      };

      revenueMonthly = await Project.aggregate([
        {
          $match: revenueMatch
        },
        {
          $group: {
            _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
            total: { $sum: "$budget" }
          }
        }
      ]);
    }

    const monthlyFinance = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const m = d.getMonth();
      const y = d.getFullYear();

      const r = revenueMonthly.find(x => x._id.month === (m + 1) && x._id.year === y)?.total || 0;
      const e = expenseMonthly.find(x => x._id.month === (m + 1) && x._id.year === y)?.total || 0;

      monthlyFinance.unshift({ month: monthsArr[m], revenue: r, expenses: e });
    }

    res.json({
      success: true,
      data: {
        projects,
        materials,
        suppliers,
        contractors,
        purchaseRequests,
        pendingPurchaseRequests,
        paidPurchaseRequests,
        unreadInvitations,
        unreadNotifications,
        plannedProjects,
        ongoingProjects,
        completedProjects,
        onHoldProjects,
        monthlyFinance,
        totalAllRevenue,
        totalAllExpenses
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error loading statistics" });
  }
};

export const getGlobalSummary = async (req, res) => {
  try {
    const [projects, active, materials, users] = await Promise.all([
      Project.countDocuments({}),
      Project.countDocuments({ status: "In Progress" }),
      Material.countDocuments({}),
      User.countDocuments({})
    ]);

    res.json({
      success: true,
      data: {
        projects: projects > 100 ? `${projects}+` : projects.toString(),
        active: active > 50 ? `${active}+` : active.toString(),
        materials: materials > 1000 ? `${Math.floor(materials/1000)}k+` : materials.toString(),
        users: users > 100 ? `${users}+` : users.toString()
      }
    });
  } catch (err) {
    console.error("Global Summary Error:", err);
    res.status(500).json({ success: false, message: "Error loading summary" });
  }
};