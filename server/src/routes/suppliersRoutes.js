// routes/supplierRoutes.js
import express from "express";
import { protect, isVerified } from "../middleware/authMiddleware.js";
import { requireSupplier, requireAdmin } from "../middleware/rbac.js";
import {
  getSuppliersAndContractors as getSuppliers,
  getSupplierCatalog,
  getGlobalResources,
  getGroupedMarketplaceRates,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../controller/contractorSupplierController.js";
import { getGlobalMaterials } from "../controller/inventoryController.js";

const router = express.Router();

// ========== STATIC ROUTES (before /:id wildcard) ==========

// All suppliers list (protected)
router.get("/", protect, getSuppliers);

// Supplier CRUD (admin only — manages supplier user accounts)
router.post("/", protect, requireAdmin, createSupplier);

// 🌍 Public: global material catalog (suppliers browse what admin created)
router.get("/global/materials", protect, getGlobalMaterials);

// 🌍 Public global resources
router.get("/global/resources", getGlobalResources);

// Marketplace rates for authenticated users
router.get("/marketplace/rates/grouped", protect, getGroupedMarketplaceRates);

// Supplier catalog CRUD (supplier adds their price to a global material)
router.post("/catalog", protect, requireSupplier, isVerified, createCatalogItem);
router.put("/catalog/:id", protect, requireSupplier, isVerified, updateCatalogItem);
router.delete("/catalog/:id", protect, requireSupplier, deleteCatalogItem);

// ========== WILDCARD /:id ROUTES ==========

// Single supplier catalog (protected)
router.get("/:id/catalog", protect, getSupplierCatalog);

// Supplier CRUD by ID (admin only)
router.put("/:id", protect, requireAdmin, updateSupplier);
router.delete("/:id", protect, requireAdmin, deleteSupplier);

export default router;
