import Material from "../models/Material.js";
import PurchaseRequest from "../models/PurchaseRequest.js";

export const getInventoryOverview = async (req, res) => {
  try {
    const totalMaterials = await Material.countDocuments();

    const materialsByStatus = await Material.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const lowStockMaterials = await Material.find({
      quantity: { $lt: 50 },
    })
      .select("name quantity minimumStock unit")
      .limit(10);

    const materialsValue = await Material.aggregate([
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ["$quantity", "$price"] } },
        },
      },
    ]);

    res.json({
      success: true,
      inventory: {
        totalMaterials,
        materialsByStatus,
        lowStockMaterials,
        totalValue: materialsValue[0]?.totalValue || 0,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch inventory overview",
      error: err.message,
    });
  }
};

export const getLowStockAlerts = async (req, res) => {
  try {
    const { threshold = 50, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const alerts = await Material.find({
      $expr: { $lt: ["$used", { $multiply: ["$allocated", 0.2] }] },
    })
      .skip(skip)
      .limit(Number(limit))
      .sort({ used: 1 });

    const total = await Material.countDocuments({
      $expr: { $lt: ["$used", { $multiply: ["$allocated", 0.2] }] },
    });

    res.json({
      success: true,
      alerts,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch low stock alerts",
      error: err.message,
    });
  }
};

export const getStockMovementHistory = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const movements = await PurchaseRequest.find({
      status: { $in: ["delivered", "received"] },
    })
      .populate("materials")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await PurchaseRequest.countDocuments({
      status: { $in: ["delivered", "received"] },
    });

    res.json({
      success: true,
      movements,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch stock movement history",
      error: err.message,
    });
  }
};

export const getMaterialsCategoryDistribution = async (req, res) => {
  try {
    const distribution = await Material.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          totalQuantity: { $sum: "$quantity" },
          totalValue: { $sum: { $multiply: ["$quantity", "$price"] } },
        },
      },
      { $sort: { totalValue: -1 } },
    ]);

    res.json({
      success: true,
      distribution,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch materials distribution",
      error: err.message,
    });
  }
};

export const getAllMaterials = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "", category = "" } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
      ];
    }
    if (category) {
      query.category = category;
    }

    const materials = await Material.find(query)
      .populate("projectId", "name")
      .populate("userId", "name")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await Material.countDocuments(query);

    res.json({
      success: true,
      materials,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching materials", error: err.message });
  }
};

export const createMaterial = async (req, res) => {
  try {
    // Admin-created materials are global platform catalog entries.
    // Strip projectId/userId from body and use the authenticated admin's ID.
    const { projectId, userId, ...rest } = req.body;
    const material = await Material.create({
      ...rest,
      userId: req.user._id,  // Always the admin who created it
      isGlobal: true,        // Mark as global catalog entry
    });
    res.status(201).json({ success: true, material });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateMaterial = async (req, res) => {
  try {
    const material = await Material.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!material) return res.status(404).json({ success: false, message: "Material not found" });
    res.json({ success: true, material });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteMaterial = async (req, res) => {
  try {
    const material = await Material.findByIdAndDelete(req.params.id);
    if (!material) return res.status(404).json({ success: false, message: "Material not found" });
    res.json({ success: true, message: "Material deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Public endpoint — suppliers use this to browse the global material catalog
export const getGlobalMaterials = async (req, res) => {
  try {
    const { search = "", category = "" } = req.query;
    const query = { isGlobal: true };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
      ];
    }
    if (category) query.category = category;

    const materials = await Material.find(query)
      .select("name code category unit rate")
      .sort({ name: 1 });

    res.json({ success: true, materials });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching global materials", error: err.message });
  }
};
