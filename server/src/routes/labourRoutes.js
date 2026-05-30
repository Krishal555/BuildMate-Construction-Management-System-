import express from "express";
import { getLabourRates, createLabourRate, estimateTaskLabour } from "../controller/labourController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router();

router.route("/rates")
  .get(protect, getLabourRates)
  .post(protect, requireAdmin, createLabourRate);

router.route("/estimate")
  .post(protect, authorize("estimator:write"), estimateTaskLabour);

export default router;
