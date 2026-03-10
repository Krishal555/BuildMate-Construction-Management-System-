import Project from "../models/Project.js";
import Material from "../models/Material.js";
import User from "../models/User.js";
import { logActivity } from "../utils/logger.js";

// GET /api/projects - Get projects belonging to user (or all if admin)
export const getProjects = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    const projects = await Project.find(query)
      .sort({ createdAt: -1 });

    res.json({ projects });
  } catch (err) {
    console.error("Error fetching projects:", err);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
};

// GET single project
export const getProjectById = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

    const project = await Project.findOne(query);

    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json(project);
  } catch (err) {
    console.error("Error fetching project:", err);
    res.status(500).json({ message: "Failed to fetch project" });
  }
};

// CREATE project
export const createProject = async (req, res) => {
  try {
    const project = await Project.create({
      ...req.body,
      user: req.user._id,
    });

    await logActivity(req.user._id, "Project Created", `Project "${project.title}" was created.`);

    res.status(201).json(project);
  } catch (err) {
    console.error("Error creating project:", err);
    res.status(500).json({ message: "Failed to create project" });
  }
};

// UPDATE project
export const updateProject = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

    const project = await Project.findOneAndUpdate(
      query,
      { $set: req.body },   // prevents replacing whole doc
      { new: true, runValidators: true }
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }

    res.json(project);
  } catch (err) {
    console.error("Error updating project:", err);
    res.status(500).json({ message: "Failed to update project" });
  }
};

// DELETE project
export const deleteProject = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

    const project = await Project.findOneAndDelete(query);

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }

    await logActivity(req.user._id, "Project Deleted", `Project "${project.title}" was deleted.`);

    res.json({ message: "Project deleted successfully" });
  } catch (err) {
    console.error("Error deleting project:", err);
    res.status(500).json({ message: "Failed to delete project" });
  }
};

// --- Sub-resource: Materials ---

// GET /api/projects/:projectId/materials
export const getProjectMaterials = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.projectId }
      : { _id: req.params.projectId, user: req.user._id };

    const project = await Project.findOne(query)
      .populate("materials.material", "name unit code")
      .populate("materials.supplier", "name email company");

    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json(project.materials);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch project materials" });
  }
};

// POST /api/projects/:projectId/materials
export const addMaterialToProject = async (req, res) => {
  try {
    const { materialId, supplierId, quantity, unitPrice, notes } = req.body;

    const [project, materialDoc, supplierDoc] = await Promise.all([
      Project.findOne({ _id: req.params.projectId, user: req.user._id }),
      Material.findById(materialId),
      User.findById(supplierId)
    ]);

    if (!project) return res.status(404).json({ message: "Project not found" });
    if (!materialDoc) return res.status(404).json({ message: "Material not found" });
    if (!supplierDoc) return res.status(404).json({ message: "Supplier not found" });

    const totalCost = Number(quantity || 0) * Number(unitPrice || 0);

    const newItem = {
      material: materialId,
      name: materialDoc.name,
      supplier: supplierId,
      supplierName: supplierDoc.name,
      supplierLocation: supplierDoc.address || "Main Site",
      unit: materialDoc.unit,
      unitPrice: Number(unitPrice),
      quantity: Number(quantity),
      totalCost,
      notes
    };

    project.materials.push(newItem);

    // Update costs
    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();
    res.status(201).json(project.materials[project.materials.length - 1]);
  } catch (err) {
    console.error("Add Material Error:", err);
    res.status(500).json({ message: "Failed to add material" });
  }
};

// PUT /api/projects/:projectId/materials/:materialId
export const updateProjectMaterial = async (req, res) => {
  try {
    const { quantity, unitPrice, notes } = req.body;
    const project = await Project.findOne({ _id: req.params.projectId, user: req.user._id });

    if (!project) return res.status(404).json({ message: "Project not found" });

    // Note: the materialId in params is the MATERIAL_ID from catalog, but sub-doc might have its own ID.
    // However, the routes use :materialId which refers to the material doc ID.
    const itemIndex = project.materials.findIndex(m => m.material.toString() === req.params.materialId);
    if (itemIndex === -1) return res.status(404).json({ message: "Material record not found in project" });

    if (quantity !== undefined) project.materials[itemIndex].quantity = Number(quantity);
    if (unitPrice !== undefined) project.materials[itemIndex].unitPrice = Number(unitPrice);
    if (notes !== undefined) project.materials[itemIndex].notes = notes;

    project.materials[itemIndex].totalCost = project.materials[itemIndex].quantity * project.materials[itemIndex].unitPrice;

    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();
    res.json(project.materials[itemIndex]);
  } catch (err) {
    console.error("Update Material Error:", err);
    res.status(500).json({ message: "Failed to update material" });
  }
};

// DELETE /api/projects/:projectId/materials/:materialId
export const removeMaterialFromProject = async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.projectId, user: req.user._id });
    if (!project) return res.status(404).json({ message: "Project not found" });

    project.materials = project.materials.filter(m => m.material.toString() !== req.params.materialId);

    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();
    res.json({ message: "Material removed from project" });
  } catch (err) {
    console.error("Remove Material Error:", err);
    res.status(500).json({ message: "Failed to remove material" });
  }
};
