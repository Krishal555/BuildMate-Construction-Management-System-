import User from "../models/User.js";
import AuditLogs from "../models/AuditLogs.js";
import SupplierCatalog from "../models/SupplierCatalog.js";
import SupplierVerification from "../models/SupplierVerification.js";
import Material from "../models/Material.js";
import Tenant from "../models/Tenant.js";

// Unified fetch for Suppliers & Contractors from User Model
export const getSuppliersAndContractors = async (req, res) => {
  try {
    const { search, category, status, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let query = {
      role: { $in: ["supplier", "contractor"] }
    };

    if (search) {
      query.$and = [
        { role: { $in: ["supplier", "contractor"] } },
        {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
          ]
        }
      ];
    }

    // Mapping category filter to roles
    if (category) {
      if (category.includes("supplier")) query.role = "supplier";
      else if (category.includes("contractor")) query.role = "contractor";
    }

    if (status) {
      if (status === "active") query.isActive = true;
      else if (status === "inactive") query.isActive = false;
    }

    const users = await User.find(query)
      .select("-password")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    // Transform User to standardized format for frontend compatibility
    const entities = users.map(u => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      category: u.role,
      status: u.isActive ? "active" : "inactive",
      isVerified: u.verified,
      createdAt: u.createdAt
    }));

    res.json({
      success: true,
      vendors: entities, // Keep key for frontend compatibility or change both
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch entities", error: err.message });
  }
};

export const getEntityById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    const verification = await SupplierVerification.findOne({ userId: user._id });

    res.json({
      success: true,
      vendor: {
        ...user.toObject(),
        category: user.role,
        status: user.isActive ? "active" : "inactive",
        isVerified: user.verified,
        verification: verification || null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching entity", error: err.message });
  }
};

export const updateEntity = async (req, res) => {
  try {
    const { name, email, phone, category } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    if (name) user.name = name;
    if (email) user.email = email.toLowerCase();
    if (phone) user.phone = phone;
    if (category) user.role = category;

    await user.save();

    res.json({ success: true, message: "Entity updated successfully", vendor: user });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to update", error: err.message });
  }
};

export const verifyEntity = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { verified: true }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    await AuditLogs.create({
      userId: req.user._id,
      action: "ENTITY_VERIFIED",
      targetId: user._id,
      details: { name: user.name, role: user.role },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: "Entity verified", vendor: user });
  } catch (err) {
    res.status(500).json({ success: false, message: "Verification failed" });
  }
};

export const deactivateEntity = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    res.json({ success: true, message: "Entity deactivated", vendor: user });
  } catch (err) {
    res.status(500).json({ success: false, message: "Action failed" });
  }
};

export const activateEntity = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: true }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    res.json({ success: true, message: "Entity activated", vendor: user });
  } catch (err) {
    res.status(500).json({ success: false, message: "Action failed" });
  }
};

export const deleteEntity = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Entity not found" });

    res.json({ success: true, message: "Entity deleted permanently" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Delete failed" });
  }
};

export const getMarketplaceStats = async (req, res) => {
  try {
    const suppliers = await User.countDocuments({ role: "supplier" });
    const contractors = await User.countDocuments({ role: "contractor" });
    const verified = await User.countDocuments({ role: { $in: ["supplier", "contractor"] }, verified: true });

    res.json({
      success: true,
      stats: {
        totalEntities: suppliers + contractors,
        totalVendors: suppliers + contractors, // Alias for dashboard compatibility
        verifiedEntities: verified,
        suppliers,
        contractors
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Stats error" });
  }
};

// --- Specialized Marketplace Lookups ---

export const getVerifiedContractorUsers = async (req, res) => {
  try {
    const users = await User.find({ role: "contractor", verified: true }).select("name email phone");
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching contractors" });
  }
};

export const getVerifiedSupplierUsers = async (req, res) => {
  try {
    const users = await User.find({ role: "supplier", verified: true }).select("name email phone");
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching suppliers" });
  }
};

export const getSupplierCatalog = async (req, res) => {
  try {
    const catalog = await SupplierCatalog.find({ supplierId: req.params.id })
      .populate("materialId", "name category unit code")
      .populate("companyId", "name");
    res.json({ success: true, catalog });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching catalog" });
  }
};

export const getGlobalResources = async (req, res) => {
  try {
    const resources = await SupplierCatalog.find({ availability: true })
      .populate("supplierId", "name email phone")
      .populate("materialId", "name category unit")
      .populate("companyId", "name")
      .sort({ updatedAt: -1 })
      .limit(50);
    res.json({ success: true, resources });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching marketplace resources" });
  }
};

export const getGroupedMarketplaceRates = async (req, res) => {
  try {
    const grouped = await SupplierCatalog.aggregate([
      {
        $lookup: {
          from: "materials",
          localField: "materialId",
          foreignField: "_id",
          as: "material"
        }
      },
      { $unwind: "$material" },
      {
        $lookup: {
          from: "users",
          localField: "supplierId",
          foreignField: "_id",
          as: "supplier"
        }
      },
      { $unwind: "$supplier" },
      {
        $lookup: {
          from: "tenants",
          localField: "tenantId",
          foreignField: "_id",
          as: "tenant"
        }
      },
      { $unwind: { path: "$tenant", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$materialId",
          materialName: { $first: "$material.name" },
          materialCategory: { $first: "$material.category" },
          materialUnit: { $first: "$material.unit" },
          providers: {
            $push: {
              _id: "$_id",
              supplierName: "$supplier.name",
              tenantId: "$tenant._id",
              tenantName: "$tenant.name",
              price: "$price",
              location: "$location",
              availability: "$availability",
              updatedAt: "$updatedAt"
            }
          }
        }
      },
      { $sort: { materialName: 1 } }
    ]);
    res.json({ success: true, grouped });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error grouping marketplace rates" });
  }
};

// ─── Supplier Catalog CRUD ────────────────────────────────────────────────────
// Suppliers browse admin-created global materials and attach their own price.

export const createCatalogItem = async (req, res) => {
  try {
    const { materialId, price, location, availability, companyId, tenantId } = req.body;
    if (!materialId || !price || !location || !tenantId) {
      return res.status(400).json({ success: false, message: "materialId, price, location and tenantId are required" });
    }

    if (!req.user || req.user.role !== "supplier") {
      return res.status(403).json({ success: false, message: "Only authenticated suppliers can submit pricing" });
    }

    const [material, tenant] = await Promise.all([
      Material.findById(materialId).select("_id"),
      Tenant.findById(tenantId).select("_id status isSuspended"),
    ]);

    if (!material) {
      return res.status(404).json({ success: false, message: "Material not found" });
    }

    if (!tenant || tenant.status !== "active" || tenant.isSuspended) {
      return res.status(400).json({ success: false, message: "Active tenant is required" });
    }

    // Prevent duplicate listing for the same supplier + material + tenant
    const existing = await SupplierCatalog.findOne({ supplierId: req.user._id, materialId, tenantId });
    if (existing) {
      return res.status(409).json({ success: false, message: "You already have a listing for this material and tenant. Please update it instead." });
    }

    const item = await SupplierCatalog.create({
      supplierId: req.user._id,
      tenantId,
      materialId,
      price: Number(price),
      location,
      availability: availability !== undefined ? Boolean(availability) : true,
      ...(companyId ? { companyId } : {}),
    });

    const populated = await SupplierCatalog.findById(item._id)
      .populate("materialId", "name category unit code")
      .populate("tenantId", "name")
      .populate("companyId", "name");

    res.status(201).json({ success: true, item: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateCatalogItem = async (req, res) => {
  try {
    const { price, location, availability, tenantId } = req.body;

    const item = await SupplierCatalog.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Catalog item not found" });

    // Only the owner supplier (or admin) can update
    if (req.user.role !== "admin" && String(item.supplierId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Forbidden: not your listing" });
    }

    if (price !== undefined) item.price = Number(price);
    if (location !== undefined) item.location = location;
    if (availability !== undefined) item.availability = Boolean(availability);
    if (tenantId !== undefined) {
      const tenant = await Tenant.findById(tenantId).select("_id status isSuspended");
      if (!tenant || tenant.status !== "active" || tenant.isSuspended) {
        return res.status(400).json({ success: false, message: "Active tenant is required" });
      }
      item.tenantId = tenantId;
    }

    await item.save();

    const populated = await SupplierCatalog.findById(item._id)
      .populate("materialId", "name category unit code")
      .populate("tenantId", "name")
      .populate("companyId", "name");

    res.json({ success: true, item: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Catalog item not found" });

    // Only the owner supplier (or admin) can delete
    if (req.user.role !== "admin" && String(item.supplierId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Forbidden: not your listing" });
    }

    await item.deleteOne();
    res.json({ success: true, message: "Catalog item removed" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createSupplier = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, message: "Name is required" });
    const email = `supplier-${Date.now()}@placeholder.local`;
    const user = await User.create({ name, email, role: "supplier", password: "Temp@1234" });
    res.status(201).json({ success: true, data: { _id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const updateSupplier = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Supplier not found" });
    if (req.body.name) user.name = req.body.name;
    await user.save();
    res.json({ success: true, data: { _id: user._id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "Supplier not found" });
    await SupplierCatalog.deleteMany({ supplierId: user._id });
    res.json({ success: true, message: "Supplier deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

