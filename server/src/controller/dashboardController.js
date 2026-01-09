import Project from "../models/Project.js";
import Material from "../models/Material.js";
import Supplier from "../models/SupplierCatalog.js";
import PurchaseRequest from "../models/PurchaseRequest.js";

export const getUserStats = async (userId) => {
  try {
    // Count documents related to the user
    const projectsCount = await Project.countDocuments({ user: userId });
    const materialsCount = await Material.countDocuments({ user: userId });
    const suppliersCount = await Supplier.countDocuments({ user: userId });
    const purchaseRequestsCount = await PurchaseRequest.countDocuments({ user: userId });

    return {
      projects: projectsCount || 0,
      materials: materialsCount || 0,
      suppliers: suppliersCount || 0,
      purchaseRequests: purchaseRequestsCount || 0,
    };
  } catch (err) {
    console.error("Error fetching user stats:", err.message);
    return {
      projects: 0,
      materials: 0,
      suppliers: 0,
      purchaseRequests: 0,
    };
  }
};
