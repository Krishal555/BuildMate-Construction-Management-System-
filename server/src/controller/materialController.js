import Material from "../models/Material.js";
import PurchaseRequest from "../models/PurchaseRequest.js";
import Project from "../models/Project.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";
import { addResourceFromRequestToProject } from "../utils/projectMaterials.js";

// GET all materials
export const getMaterials = async (req, res) => {
  try {
    const filter = {};
    const projectId = req.query.projectId;

    if (projectId && projectId !== "undefined") {
      filter.projectId = projectId;
      
      const [paidRequests, project, allLogs] = await Promise.all([
        PurchaseRequest.find({ projectId: projectId, paymentStatus: "Paid" }),
        Project.findById(projectId),
        DailyMaterialLog.find({ project: projectId })
      ]);

      // 1. Sync from PurchaseRequests (Stock In)
      if (paidRequests && paidRequests.length > 0) {
        for (const pr of paidRequests) {
          await addResourceFromRequestToProject(pr);
        }
      }

      // 2. Sync from Project's existing embedded materials (Full Recovery)
      if (project && project.materials) {
        const ownerId = project.user?._id || project.user;
        for (const m of project.materials) {
            let trackerMat = await Material.findOne({ projectId: project._id, name: m.name });
            if (!trackerMat) {
                console.log(`Recovering material ${m.name} for project ${project._id}`);
                await Material.create({
                    userId: ownerId,
                    projectId: project._id,
                    name: m.name,
                    unit: m.unit || "unit",
                    allocated: m.quantity || 0,
                    used: 0,
                    rate: m.unitPrice || 0,
                    category: "Structural",
                    supplierName: m.supplierName || "N/A"
                });
            }
        }
      }

      // 3. Sync from DailyMaterialLog (Stock Out)
      // Aggregate all consumption for this project
      const materialUsageMap = {};
      allLogs.forEach(log => {
        log.materials.forEach(item => {
          if (!materialUsageMap[item.materialName]) materialUsageMap[item.materialName] = 0;
          materialUsageMap[item.materialName] += Number(item.usedQuantity);
        });
      });

      // Update all project materials with aggregated usage
      for (const [matName, usage] of Object.entries(materialUsageMap)) {
        await Material.findOneAndUpdate(
          { projectId: projectId, name: matName },
          { $set: { used: usage } }
        );
      }
    }
    
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 100));
    const materials = await Material.find(filter).limit(limit);
    res.json({ success: true, count: materials.length, data: materials });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// CREATE material
export const createMaterial = async (req, res) => {
  try {
    if (!req.body.projectId) return res.status(400).json({ success: false, message: "projectId is required" });
    const material = await Material.create({ ...req.body, userId: req.user._id });
    res.status(201).json({ success: true, data: material });
  } catch (err) {
    console.error("Error creating material:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// UPDATE material
export const updateMaterial = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true,
    });

    if (!material)
      return res.status(403).json({ success: false, message: "Not authorized to update this material" });

    res.json({ success: true, data: material });
  } catch (err) {
    console.error("Error updating material:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE material
export const deleteMaterial = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOne(filter);
    if (!material)
      return res.status(403).json({ success: false, message: "Not authorized to delete this material" });

    await material.deleteOne();
    res.json({ success: true, message: "Material deleted successfully" });
  } catch (err) {
    console.error("Error deleting material:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
