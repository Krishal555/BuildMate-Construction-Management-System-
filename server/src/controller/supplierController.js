import SupplierCatalog from "../models/SupplierCatlog.js";
import User from "../models/User.js";

// Get all suppliers
export const getSuppliers = async (req, res) => {
  try {
    const suppliers = await User.find({ role: "supplier" }).select("-passwordHash");
    res.json(suppliers);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Get supplier catalog
export const getSupplierCatalog = async (req, res) => {
  try {
    const catalog = await SupplierCatalog.find({ supplierId: req.params.id })
      .populate("materialId", "name unit code");
    res.json(catalog);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Create supplier catalog item
export const createCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.create(req.body);
    res.status(201).json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Update catalog item
export const updateCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Catalog item not found" });
    res.json(item);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Delete catalog item
export const deleteCatalogItem = async (req, res) => {
  try {
    const item = await SupplierCatalog.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Catalog item not found" });
    res.json({ message: "Catalog item deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
