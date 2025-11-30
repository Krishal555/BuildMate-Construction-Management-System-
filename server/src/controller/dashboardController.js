import Project from "../models/Project.js";
import Material from "../models/Material.js";
import Supplier from "../models/SupplierCatlog.js";
import PurchaseRequest from "../models/PurchaseRequest.js";

export const getUserStats = async (userId) => {
  // Count documents related to the user (adjust if global stats are needed)
  const projectsCount = await Project.countDocuments({ user: userId });
  const materialsCount = await Material.countDocuments({ user: userId });
  const suppliersCount = await Supplier.countDocuments({ user: userId });
  const purchaseRequestsCount = await PurchaseRequest.countDocuments({ user: userId });

  return {
    projects: projectsCount,
    materials: materialsCount,
    suppliers: suppliersCount,
    purchaseRequests: purchaseRequestsCount,
  };
};
