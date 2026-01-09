import express from "express";
import { createPrice, getGlobalPrices, deletePrice } from "../controllers/priceController.js";
import { protect } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/", getGlobalPrices);
router.post("/", protect, isAdmin, createPrice);
router.delete("/:id", protect, isAdmin, deletePrice);

export default router;
