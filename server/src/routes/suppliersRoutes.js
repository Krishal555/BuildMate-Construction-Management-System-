import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getSuppliers, getSupplierCatalog, createCatalogItem, updateCatalogItem, deleteCatalogItem } from "../controller/supplierController.js";

const router = express.Router();

router.get("/", protect, getSuppliers);
router.get("/:id/catalog", protect, getSupplierCatalog);
router.post("/catalog", protect, authorize("supplier","admin"), createCatalogItem);
router.put("/catalog/:id", protect, authorize("supplier","admin"), updateCatalogItem);
router.delete("/catalog/:id", protect, authorize("supplier","admin"), deleteCatalogItem);

export default router;
