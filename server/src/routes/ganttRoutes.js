import express from "express";
import { getTasks, createTask, updateTask, deleteTask } from "../controller/ganttController.js";
import { protect } from "../middleware/authMiddleware.js";
import { projectAccess } from "../middleware/projectAccessMiddleware.js";

const router = express.Router({ mergeParams: true });

router.use(protect, projectAccess);

router.route("/")
  .get(getTasks)
  .post(createTask);

router.route("/:taskId")
  .put(updateTask)
  .delete(deleteTask);

export default router;
