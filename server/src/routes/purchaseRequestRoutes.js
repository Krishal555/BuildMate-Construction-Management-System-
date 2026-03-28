import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getPurchaseRequests, createPurchaseRequest, updatePurchaseRequest, deletePurchaseRequest, addRequestFeedback } from "../controller/purchaseRequestController.js";

const router = express.Router();

router.get("/", protect, getPurchaseRequests);
router.post("/", protect, createPurchaseRequest);
router.put("/:id", protect, updatePurchaseRequest);
router.post("/:id/feedback", protect, addRequestFeedback);
router.delete("/:id", protect, authorize("admin", "owner"), deletePurchaseRequest);

export default router;
