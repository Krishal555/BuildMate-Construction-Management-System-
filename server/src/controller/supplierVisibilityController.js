import SupplierProjectVisibility from "../models/SupplierProjectVisibility.js";
import ProjectMember from "../models/ProjectMember.js";

/**
 * POST /api/supplier/projects/:projectId/hide
 * Supplier hides a project from their own dashboard only.
 * Does NOT delete the project globally.
 */
export const hideProject = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const { projectId } = req.params;

    // Verify supplier has accepted membership for this project
    const membership = await ProjectMember.findOne({
      userId: supplierId,
      projectId,
      status: "Accepted",
    }).lean();

    if (!membership && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not an accepted member of this project.",
      });
    }

    await SupplierProjectVisibility.findOneAndUpdate(
      { supplierId, projectId },
      { hidden: true },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ success: true, message: "Project hidden from your dashboard." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to hide project", error: error.message });
  }
};

/**
 * DELETE /api/supplier/projects/:projectId/hide
 * Supplier un-hides a project (restores it to their dashboard).
 */
export const unhideProject = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const { projectId } = req.params;

    await SupplierProjectVisibility.findOneAndUpdate(
      { supplierId, projectId },
      { hidden: false }
    );

    res.json({ success: true, message: "Project restored to your dashboard." });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to unhide project", error: error.message });
  }
};

/**
 * GET /api/supplier/projects/hidden
 * Returns list of projectIds hidden by this supplier.
 */
export const getHiddenProjects = async (req, res) => {
  try {
    const supplierId = req.user._id;
    const hidden = await SupplierProjectVisibility.find({ supplierId, hidden: true })
      .select("projectId")
      .lean();
    res.json({ success: true, data: hidden.map((h) => h.projectId) });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch hidden projects", error: error.message });
  }
};
