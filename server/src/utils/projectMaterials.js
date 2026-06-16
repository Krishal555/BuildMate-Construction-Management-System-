import Project from "../models/Project.js";
import Material from "../models/Material.js";
import User from "../models/User.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";

/**
 * Automatically adds a material from a PurchaseRequest to its Project.
 * @param {Object} request - The PurchaseRequest document (populated with materialId, supplierId, projectId)
 */
export const addResourceFromRequestToProject = async (request) => {
  try {
    const { projectId, materialId, supplierId, quantity, totalAmount } = request;

    if (!projectId || !supplierId) {
      console.warn("Insufficient data in PurchaseRequest (projectId/supplierId missing).");
      return;
    }

    // 1. Fetch dependencies
    const [project, supplierDoc] = await Promise.all([
      Project.findById(projectId),
      User.findById(supplierId)
    ]);

    if (!project || !supplierDoc) {
      console.warn("Could not find Project or Supplier to sync.");
      return;
    }

    // 2. Check if already synced using PR ID to prevent duplicates
    const alreadyExists = project.materials?.some(m => m.purchaseRequestId?.toString() === request._id.toString());
    if (alreadyExists) return;

    // 3. Resolve Material Metadata
    let targetMaterialId = materialId;
    let materialName = request.material;
    let materialUnit = "unit";
    let materialCategory = "Structural";

    // If materialId is missing, try to find a global one by name
    if (!targetMaterialId) {
       const globalMat = await Material.findOne({ name: request.material, projectId: { $exists: false } });
       if (globalMat) {
         targetMaterialId = globalMat._id;
         materialUnit = globalMat.unit;
         materialCategory = globalMat.category;
       }
    } else {
       const materialDoc = await Material.findById(targetMaterialId);
       if (materialDoc) {
         materialName = materialDoc.name;
         materialUnit = materialDoc.unit;
         materialCategory = materialDoc.category;
       }
    }

    const qty = Number(quantity) || 0;
    const total = Number(totalAmount) || 0;
    const unitPrice = qty > 0 ? (total / qty) : 0;

    // 4. Update Project embedded materials
    const newItem = {
      material: targetMaterialId || null,
      name: materialName,
      supplier: supplierId,
      supplierName: supplierDoc.name,
      supplierLocation: supplierDoc.address || "Main Site",
      unit: materialUnit,
      unitPrice: unitPrice,
      quantity: qty,
      totalCost: total,
      purchaseRequestId: request._id,
      status: request.status || "Approved",
      paymentStatus: request.paymentStatus || "Paid",
      notes: `Order via Purchase Request #${request._id.toString().slice(-6)}: ${request.material}`
    };

    project.materials.push(newItem);

    // Update Project costs
    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();
    console.log(`Successfully added ${qty} ${materialUnit} of ${materialName} to project "${project.title}"`);

    // 5. Sync to Material collection (for Material Tracker UI)
    let trackerMaterial = await Material.findOne({ 
      projectId: projectId, 
      name: materialName 
    });

    if (trackerMaterial) {
      trackerMaterial.allocated += qty;
      trackerMaterial.rate = unitPrice; 
      trackerMaterial.supplierName = supplierDoc.name;
      await trackerMaterial.save();
    } else {
      await Material.create({
        userId: request.requesterId?._id || request.requesterId || supplierId,
        projectId: projectId,
        name: materialName,
        unit: materialUnit,
        allocated: qty,
        used: 0,
        rate: unitPrice,
        category: materialCategory,
        supplierName: supplierDoc.name
      });
    }

    // 6. Record in Daily Tracking logs as an arrival event
    const requester = request.requesterId?._id || request.requesterId || supplierId;
    if (requester) {
      const newLog = new DailyMaterialLog({
        project: projectId,
        user: requester,
        date: Date.now(),
        materials: [{
          materialName: materialName,
          usedQuantity: 0, // Arrival only
          leftQuantity: qty,
          unitPrice: unitPrice,
          cost: total,
          unit: materialUnit
        }],
        notes: `Auto-recorded arrival from Paid Purchase Request #${request._id.toString().slice(-6)}`
      });
      await newLog.save();
    }

  } catch (error) {
    console.error("Error adding resource from request to project:", error);
  }
};
