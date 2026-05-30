import express from "express";
import { saveEstimate, getEstimates, deleteEstimate, updateEstimate } from "../controller/estimateController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { resolveEstimateProject } from "../middleware/resolveProjectMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router();

router.post("/", protect, projectAccess, requireAssignedProject, authorize("estimator:write"), saveEstimate);
router.get("/", protect, requireAssignedProject, getEstimates);
router.put("/:id", protect, resolveEstimateProject, projectAccess, requireAssignedProject, authorize("estimator:write"), updateEstimate);
router.delete("/:id", protect, resolveEstimateProject, projectAccess, requireAssignedProject, authorize("estimator:write"), deleteEstimate);

export default router;
