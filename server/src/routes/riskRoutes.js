import express from "express";
import { getRisks, createRisk, updateRisk } from "../controller/riskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(requireAssignedProject, getRisks)
  .post(requireAssignedProject, authorize("risk:write"), createRisk);

router.route("/:riskId")
  .put(requireAssignedProject, authorize("risk:write"), updateRisk);

export default router;
