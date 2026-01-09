import SupplierCatalog from "../models/SupplierCatalog.js";
import User from "../models/User.js";
import Material from "../models/Material.js";

/**
 * GET all suppliers (Admin, PM, Engineer)
 */
export const getSuppliers = async (req, res) => {
  try {
    const suppliers = await User.find({ role: "supplier" }).select("-passwordHash");
    res.json(suppliers);
  } catch (err) {
    console.error("getSuppliers error:", err);
    res.status(500).json({ message: "Failed to fetch suppliers" });
  }
};

/**
 * GET catalog of a single supplier
 */
export const getSupplierCatalog = async (req, res) => {
  try {
    const catalog = await SupplierCatalog.find({ supplierId: req.params.id })
      .populate("materialId", "name unit code")
      .populate("supplierId", "name email");

    res.json(catalog);
  } catch (err) {
    console.error("getSupplierCatalog error:", err);
    res.status(500).json({ message: "Failed to fetch supplier catalog" });
  }
};

/**
 * CREATE catalog item (Supplier or Admin)
 */
export const createCatalogItem = async (req, res) => {
  try {
    const supplierId = req.user.role === "supplier" ? req.user._id : req.body.supplierId;
    if (!supplierId || !req.body.materialId || !req.body.price || !req.body.location) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const newItem = await SupplierCatalog.create({
      supplierId,
      materialId: req.body.materialId,
      price: req.body.price,
      location: req.body.location,
      availability: true,
    });

    // Populate before returning so front-end can see supplier and material names
    const populatedItem = await SupplierCatalog.findById(newItem._id)
      .populate("supplierId", "name email")
      .populate("materialId", "name unit code");

    res.status(201).json(populatedItem);
  } catch (err) {
    console.error("createCatalogItem error:", err);
    res.status(500).json({ message: "Failed to create catalog item" });
  }
};

/**
 * UPDATE catalog item
 */
export const updateCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Catalog item not found" });

    // Only supplier who owns it or admin can update
    if (req.user.role === "supplier" && item.supplierId.toString() !== req.user._id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    Object.assign(item, req.body);
    await item.save();

    const populatedItem = await SupplierCatalog.findById(item._id)
      .populate("supplierId", "name email")
      .populate("materialId", "name unit code");

    res.json(populatedItem);
  } catch (err) {
    console.error("updateCatalogItem error:", err);
    res.status(500).json({ message: "Failed to update catalog item" });
  }
};

/**
 * DELETE catalog item
 */
export const deleteCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Catalog item not found" });

    if (req.user.role === "supplier" && item.supplierId.toString() !== req.user._id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await item.deleteOne();
    res.json({ message: "Catalog item deleted" });
  } catch (err) {
    console.error("deleteCatalogItem error:", err);
    res.status(500).json({ message: "Failed to delete catalog item" });
  }
};

/**
 * GET global resources (all users)
 */
export const getGlobalResources = async (req, res) => {
  try {
    // Fetch only available resources
    const resources = await SupplierCatalog.find({ availability: true })
      .populate({ path: "supplierId", select: "name email" })
      .populate({ path: "companyId", select: "name" })
      .populate({ path: "materialId", select: "name unit code" })
      .lean(); // converts Mongoose doc to plain object

    // Safety: replace missing references with default values
    const safeResources = resources.map(r => ({
      ...r,
      supplierId: r.supplierId || { name: "Unknown Supplier", _id: null },
      companyId: r.companyId || { name: "N/A", _id: null },
      materialId: r.materialId || { name: "Unknown Material", _id: null },
    }));

    res.json(safeResources);
  } catch (err) {
    console.error("getGlobalResources error:", err);
    res.status(500).json({ message: "Failed to fetch global resources" });
  }
};

