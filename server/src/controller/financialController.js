import Project from "../models/Project.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import CostEstimate from "../models/CostEstimate.js";

export const getFinancialOverview = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    let dateQuery = {};

    if (startDate && endDate) {
      dateQuery = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };
    }

    // Revenue from completed projects
    const revenue = await Project.aggregate([
      { $match: { ...dateQuery, status: "Completed" } },
      {
        $group: {
          _id: null,
          total: { $sum: "$budget" },
        },
      },
    ]);

    // Expenses from purchase requests
    const expenses = await PurchaseRequest.aggregate([
      { $match: { ...dateQuery, paymentStatus: "Paid" } },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
        },
      },
    ]);

    // Budget allocations from cost estimates
    const budgetAllocations = await CostEstimate.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: "$category",
          amount: { $sum: "$estimatedCost" },
          percentage: { $avg: "$percentageOfTotal" },
        },
      },
      { $sort: { amount: -1 } },
    ]);

    const revenueTotal = revenue[0]?.total || 0;
    const expensesTotal = expenses[0]?.total || 0;
    const netProfit = revenueTotal - expensesTotal;
    const profitMargin = revenueTotal > 0 ? (netProfit / revenueTotal) * 100 : 0;

    res.json({
      success: true,
      financial: {
        revenue: revenueTotal,
        expenses: expensesTotal,
        netProfit,
        profitMargin: profitMargin.toFixed(2),
        budgetAllocations,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch financial overview",
      error: err.message,
    });
  }
};

export const getPaymentAnalytics = async (req, res) => {
  try {
    const paymentStatus = await PurchaseRequest.aggregate([
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          amount: { $sum: "$totalAmount" },
        },
      },
    ]);

    const monthlyRevenue = await Project.aggregate([
      {
        $match: { status: "Completed" },
      },
      {
        $group: {
          _id: {
            year: { $year: "$completionDate" },
            month: { $month: "$completionDate" },
          },
          revenue: { $sum: "$budget" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
      { $limit: 12 },
    ]);

    res.json({
      success: true,
      analytics: {
        paymentStatus,
        monthlyRevenue,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch payment analytics",
      error: err.message,
    });
  }
};

export const getRevenueByCategory = async (req, res) => {
  try {
    const revenueByCategory = await Project.aggregate([
      { $match: { status: "Completed" } },
      {
        $group: {
          _id: "$category",
          revenue: { $sum: "$budget" },
          count: { $sum: 1 },
          avgBudget: { $avg: "$budget" },
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    res.json({
      success: true,
      revenueByCategory,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch revenue by category",
      error: err.message,
    });
  }
};
