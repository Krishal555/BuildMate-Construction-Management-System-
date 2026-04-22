import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";

export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ projectId: req.params.projectId });
    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const createTask = async (req, res) => {
  try {
    const { projectId } = req.params;
    const task = await Task.create({ ...req.body, projectId });
    
    // Notify Team
    const recipients = await getProjectTeamIds(projectId, req.user._id);
    if (recipients.length > 0) {
      const project = await Project.findById(projectId);
      await notifyUsers(
        recipients,
        "New Task Created",
        `[${project?.title}] Phase "${task.text}" added to schedule by ${req.user.name}.`,
        "task",
        { projectId, event: "TASK_CREATED" }
      );
    }

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const updateTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.taskId, req.body, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });

    // Notify on completion
    if (req.body.progress >= 1 && task.projectId) {
      const recipients = await getProjectTeamIds(task.projectId, req.user._id);
      const project = await Project.findById(task.projectId);
      await notifyUsers(
        recipients,
        "Task Completed",
        `[${project?.title}] Phase "${task.text}" was marked as completed.`,
        "success",
        { projectId: task.projectId, event: "TASK_COMPLETED" }
      );
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.taskId);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
