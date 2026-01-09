// routes/supplierRoutes.js
import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getSuppliers,
  getSupplierCatalog,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  getGlobalResources
} from "../controller/supplierController.js";

const router = express.Router();

// All suppliers list (protected)
router.get("/", protect, getSuppliers);

// Single supplier catalog (protected)
router.get("/:id/catalog", protect, getSupplierCatalog);

// 🌍 Public global resources
router.get("/global/resources", getGlobalResources);

// Supplier/Admin catalog CRUD (protected)
router.post("/catalog", protect, authorize("supplier", "admin"), createCatalogItem);
router.put("/catalog/:id", protect, authorize("supplier", "admin"), updateCatalogItem);
router.delete("/catalog/:id", protect, authorize("supplier", "admin"), deleteCatalogItem);

export default router;
