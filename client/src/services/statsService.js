import Project from "../../../server/src/models/Project.js";
import Material from "../../../server/src/models/Material.js";
import Supplier from "../../../server/src/models/SupplierCatalog.js";
import PurchaseRequest from "../../../server/src/models/PurchaseRequest.js";

/**
 * Aggregates dashboard statistics for a given user.
 * @param {string} userId - The authenticated user's ID
 * @returns {Object} - Counts of related resources
 */
export const getUserStats = async (userId) => {
  try {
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
  } catch (error) {
    console.error("Error fetching user stats:", error);
    throw new Error("Failed to retrieve user statistics.");
  }
};