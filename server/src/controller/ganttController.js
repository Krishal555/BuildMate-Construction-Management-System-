import Task from "../models/Task.js";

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
    const task = await Task.create({ ...req.body, projectId: req.params.projectId });
    
    // Notify stakeholders about new task
    try {
        const Project = (await import('../models/Project.js')).default;
        const project = await Project.findById(req.params.projectId);
        if (project) {
          const recipients = [
              project.user,
              ...(project.clients || []),
              project.projectManager,
              ...(project.engineers || [])
          ].filter(id => id && id.toString() !== req.user?._id?.toString());

          const notifyUsers_fn = (await import('../utils/notifications.js')).notifyUsers;
          await notifyUsers_fn(
              recipients,
              "New Task Assigned",
              `A new phase "${task.text}" has been added to project "${project.title}".`,
              "task",
              { projectId: project._id, event: "TASK_CREATED" }
          );
        }
    } catch(e) { console.error("Task notify failed:", e); }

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
    if (req.body.progress === 1 || req.body.progress === 100) {
      try {
        const Project = (await import('../models/Project.js')).default;
        const project = await Project.findById(task.projectId);
        const recipients = [project.user, ...(project.clients || []), project.projectManager].filter(id => id && id.toString() !== req.user?._id?.toString());
        const notifyUsers_fn = (await import('../utils/notifications.js')).notifyUsers;
        await notifyUsers_fn(recipients, "Task Milestone Achieved", `Phase "${task.text}" in project "${project.title}" has been completed.`, "success", { projectId: project._id });
      } catch (e) { }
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
