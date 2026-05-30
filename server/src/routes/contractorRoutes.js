import express from "express";
import {
    getSuppliersAndContractors as getContractors,
    verifyEntity as verifyContractor,
    getVerifiedContractorUsers,
    getVerifiedSupplierUsers,
} from "../controller/contractorSupplierController.js";

import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";

// Stubs for missing functionality
const createContractor = (req, res) => res.status(501).json({ message: "Not implemented" });

const router = express.Router();

// Public — all marketplace contractor listings
router.get("/", getContractors);

// Protected — verified contractor/supplier *user accounts* (for project forms & dropdowns)
router.get("/verified-users", protect, getVerifiedContractorUsers);
router.get("/verified-suppliers", protect, getVerifiedSupplierUsers);

router.post("/", protect, createContractor);
router.patch("/:id/verify", protect, requireAdmin, verifyContractor);

export default router;
