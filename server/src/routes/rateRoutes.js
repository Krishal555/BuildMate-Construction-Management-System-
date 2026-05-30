import express from "express";
import { getRates, updateRate, initializeRates } from "../controller/rateController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";

const router = express.Router();

router.get("/", protect, getRates);
router.put("/:key", protect, requireAdmin, updateRate);
router.post("/init", protect, requireAdmin, initializeRates); // Protected in production

export default router;
