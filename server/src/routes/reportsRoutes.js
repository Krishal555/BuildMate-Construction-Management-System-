const express = require("express")
const router = express.Router()
const Project = require("../models/Project")

// Get dashboard stats
router.get("/stats", async (req, res) => {
  try {
    const totalProjects = await Project.countDocuments()
    const activeProjects = await Project.countDocuments({ status: "ongoing" })
    const completedProjects = await Project.countDocuments({ status: "completed" })

    const projects = await Project.find()
    const totalBudget = projects.reduce((sum, p) => sum + (p.budget?.total || 0), 0)
    const totalSpent = projects.reduce((sum, p) => sum + (p.budget?.spent || 0), 0)

    res.json({
      totalProjects,
      activeProjects,
      completedProjects,
      totalBudget,
      totalSpent,
      avgProgress: projects.reduce((sum, p) => sum + p.progress, 0) / projects.length || 0,
    })
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message })
  }
})

module.exports = router
