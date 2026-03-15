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

    if (!projectId || !materialId || !supplierId) {
      console.warn("Insufficient data in PurchaseRequest to add to project materials.");
      return;
    }

    const [project, materialDoc, supplierDoc] = await Promise.all([
      Project.findById(projectId),
      Material.findById(materialId),
      User.findById(supplierId)
    ]);

    if (!project || !materialDoc || !supplierDoc) {
      console.warn("Could not find Project, Material, or Supplier to sync materials.");
      return;
    }

    const alreadyExists = project.materials.some(m => m.purchaseRequestId?.toString() === request._id.toString());
    if (alreadyExists) {
      console.log(`Purchase request ${request._id} already synced to project.`);
      return;
    }

    const qty = Number(quantity) || 0;
    const total = Number(totalAmount) || 0;
    const unitPrice = qty > 0 ? (total / qty) : 0;

    const newItem = {
      material: materialId,
      name: materialDoc.name,
      supplier: supplierId,
      supplierName: supplierDoc.name,
      supplierLocation: supplierDoc.address || "Main Site",
      unit: materialDoc.unit,
      unitPrice: unitPrice,
      quantity: qty,
      totalCost: total,
      purchaseRequestId: request._id,
      status: request.status || "Approved",
      paymentStatus: request.paymentStatus || "Paid",
      notes: `Order via Purchase Request #${request._id.toString().slice(-6)}: ${request.material}`
    };

    project.materials.push(newItem);

    // Update costs
    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();
    console.log(`Successfully added ${qty} ${materialDoc.unit} of ${materialDoc.name} to project "${project.title}"`);

    // Add entry to daily tracking (DailyMaterialLog) automatically when paid
    const requester = request.requesterId?._id || request.requesterId || supplierId;
    if (requester) {
      const newLog = new DailyMaterialLog({
        project: projectId,
        user: requester,
        date: Date.now(),
        materials: [{
          materialName: materialDoc.name,
          usedQuantity: 0, // 0 used upon purchase
          leftQuantity: qty,
          unitPrice: unitPrice,
          cost: total,
          unit: materialDoc.unit
        }],
        notes: `Auto-recorded from Paid Purchase Request #${request._id.toString().slice(-6)}`
      });
      await newLog.save();
      console.log(`Successfully added material record to daily tracking for project "${project.title}"`);
    } else {
      console.warn("Could not find requester ID to create Daily tracking log.");
    }

  } catch (error) {
    console.error("Error adding resource from request to project:", error);
  }
};
