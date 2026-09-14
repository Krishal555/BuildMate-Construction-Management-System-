import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireSupplier } from "../middleware/rbac.js";
import {
  hideProject,
  unhideProject,
  getHiddenProjects,
} from "../controller/supplierVisibilityController.js";

const router = express.Router();

// All routes require authenticated supplier
router.use(protect, requireSupplier);

router.get("/projects/hidden", getHiddenProjects);
router.post("/projects/:projectId/hide", hideProject);
router.delete("/projects/:projectId/hide", unhideProject);

export default router;
