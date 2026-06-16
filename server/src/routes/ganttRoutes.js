import express from "express";
import { getTasks, createTask, updateTask, deleteTask } from "../controller/ganttController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";
import { requireAssignedProject } from "../middleware/rbac.js";
import { authorize } from "../utils/permissions.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(requireAssignedProject, getTasks)
  .post(requireAssignedProject, authorize("gantt:write"), createTask);

router.route("/:taskId")
  .put(requireAssignedProject, authorize("gantt:write"), updateTask)
  .delete(requireAssignedProject, authorize("gantt:write"), deleteTask);

export default router;
