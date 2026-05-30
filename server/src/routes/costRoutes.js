import express from "express";
import { getCostEstimate, upsertCostEstimate } from "../controller/costController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(requireAssignedProject, getCostEstimate)
  .post(requireAssignedProject, authorize("estimator:write"), upsertCostEstimate)
  .put(requireAssignedProject, authorize("estimator:write"), upsertCostEstimate);

export default router;
