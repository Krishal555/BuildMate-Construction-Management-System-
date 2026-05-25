import express from "express";
import { getCostEstimate, upsertCostEstimate } from "../controller/costController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(getCostEstimate)
  .post(upsertCostEstimate)
  .put(upsertCostEstimate);

export default router;
