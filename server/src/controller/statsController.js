import Project from "../models/Project.js";
import Material from "../models/Material.js";
import Company from "../models/Company.js";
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

    const projectFilter = role === "admin"
      ? {}
      : {
        $or: [
          { user: userId },
          { client: userId },
          { projectManager: userId },
          { engineers: userId }
        ]
      };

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

    // Fetch counts
    const [projects, materials, suppliers, purchaseRequests, pendingPurchaseRequests, paidPurchaseRequests, unreadInvitations, unreadNotifications] = await Promise.all([
      Project.countDocuments(projectFilter),
      Material.countDocuments(role === "admin" ? {} : { userId: userId }),
      User.countDocuments({ role: "supplier" }),
      PurchaseRequest.countDocuments(prFilter),
      PurchaseRequest.countDocuments({ ...prFilter, status: "Pending", isRead: false }),
      PurchaseRequest.countDocuments({ ...prFilter, paymentStatus: "Paid" }),
      ProjectInvitation.countDocuments({ email: userEmail, isRead: false }),
      Notification.countDocuments({ userId: userId, read: false })
    ]);

    // Status breakdown
    const plannedProjects = await Project.countDocuments({ ...projectFilter, status: "Planned" });
    const ongoingProjects = await Project.countDocuments({ ...projectFilter, status: "In Progress" });
    const completedProjects = await Project.countDocuments({ ...projectFilter, status: "Completed" });
    const onHoldProjects = await Project.countDocuments({ ...projectFilter, status: "On Hold" });


    // Global Totals (All Time)
    let totalAllRevenue = 0;
    let totalAllExpenses = 0;

    // PM perspective
    const pmRevenue = await Project.aggregate([
      {
        $match: {
          $or: [
            { user: new mongoose.Types.ObjectId(userId) },
            { client: new mongoose.Types.ObjectId(userId) },
            { projectManager: new mongoose.Types.ObjectId(userId) },
            { engineers: new mongoose.Types.ObjectId(userId) }
          ]
        }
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
        createdAt: { $gte: sixMonthsAgo }
      };
      if (role !== "admin") {
        revenueMatch.$or = [
          { user: new mongoose.Types.ObjectId(userId) },
          { client: new mongoose.Types.ObjectId(userId) },
          { projectManager: new mongoose.Types.ObjectId(userId) },
          { engineers: new mongoose.Types.ObjectId(userId) }
        ];
      }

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
      projects,
      materials,
      suppliers,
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
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error loading statistics" });
  }
};