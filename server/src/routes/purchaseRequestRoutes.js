import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getPurchaseRequests, createPurchaseRequest, updatePurchaseRequest, deletePurchaseRequest } from "../controller/purchaseRequestController.js";

const router = express.Router();

router.get("/", protect, authorize("admin","owner","contractor"), getPurchaseRequests);
router.post("/", protect, createPurchaseRequest);
router.put("/:id", protect, authorize("admin","owner","contractor"), updatePurchaseRequest);
router.delete("/:id", protect, authorize("admin","owner"), deletePurchaseRequest);

export default router;
