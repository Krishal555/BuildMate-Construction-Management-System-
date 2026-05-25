// routes/supplierRoutes.js
import express from "express";
import { protect, authorize, isVerified } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/rbacMiddleware.js";
import {
  getSuppliersAndContractors as getSuppliers,
  getSupplierCatalog,
  getGlobalResources,
  getGroupedMarketplaceRates,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
} from "../controller/contractorSupplierController.js";
import { getGlobalMaterials } from "../controller/inventoryController.js";

const router = express.Router();

// All suppliers list (protected)
router.get("/", protect, getSuppliers);

// Single supplier catalog (protected)
router.get("/:id/catalog", protect, getSupplierCatalog);

// 🌍 Public: global material catalog (suppliers browse what admin created)
router.get("/global/materials", protect, getGlobalMaterials);

// 🌍 Public global resources
router.get("/global/resources", getGlobalResources);

// Marketplace rates for authenticated users
router.get("/marketplace/rates/grouped", protect, getGroupedMarketplaceRates);

// Supplier catalog CRUD (supplier adds their price to a global material)
router.post("/catalog", protect, requirePermission("supplier:pricing"), authorize("supplier", "admin"), isVerified, createCatalogItem);
router.put("/catalog/:id", protect, requirePermission("supplier:pricing"), authorize("supplier", "admin"), isVerified, updateCatalogItem);
router.delete("/catalog/:id", protect, requirePermission("supplier:pricing"), authorize("supplier", "admin"), deleteCatalogItem);

export default router;
