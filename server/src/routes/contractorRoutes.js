import express from "express";
import {
    getContractors,
    createContractor,
    verifyContractor,
    getVerifiedContractorUsers,
    getVerifiedSupplierUsers,
} from "../controller/contractorController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public — all marketplace contractor listings
router.get("/", getContractors);

// Protected — verified contractor/supplier *user accounts* (for project forms & dropdowns)
router.get("/verified-users", protect, getVerifiedContractorUsers);
router.get("/verified-suppliers", protect, getVerifiedSupplierUsers);

router.post("/", protect, createContractor);
router.patch("/:id/verify", protect, authorize("admin"), verifyContractor);

export default router;
