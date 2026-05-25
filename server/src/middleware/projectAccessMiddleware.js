import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";

const ADMIN_ROLES = new Set(["admin", "ADMIN"]);

export const projectRoleFields = ["user", "projectManager", "clients", "engineers", "assignedContractors"];

export const buildProjectMembershipQuery = async (user) => {
  const userId = user?._id || user?.userId;
  if (!userId) return { _id: null };

  if (ADMIN_ROLES.has(user.role)) return {};

  const memberships = await ProjectMember.find({
    userId,
    status: "Accepted",
  }).select("projectId").lean();

  const memberProjectIds = memberships.map((membership) => membership.projectId).filter(Boolean);

  return {
    $or: [
      { user: userId },
      { projectManager: userId },
      { clients: userId },
      { engineers: userId },
      { assignedContractors: userId },
      { "materials.supplier": userId },
      { _id: { $in: memberProjectIds } },
    ],
  };
};

const hasLegacyProjectAccess = (project, userId) => {
  const id = String(userId);
  return (
    String(project.user || "") === id ||
    String(project.projectManager || "") === id ||
    (Array.isArray(project.clients) && project.clients.some((member) => String(member) === id)) ||
    (Array.isArray(project.engineers) && project.engineers.some((member) => String(member) === id)) ||
    (Array.isArray(project.assignedContractors) && project.assignedContractors.some((member) => String(member) === id)) ||
    (Array.isArray(project.materials) && project.materials.some((item) => String(item?.supplier || "") === id))
  );
};

/**
 * Middleware to control access to projects.
 * Access is allowed if:
 *   1. User is ADMIN
 *   2. User is the project owner (project.user)
 *   3. User has an Accepted record in ProjectMember for this project
 * Block unauthorized access with 403.
 */
export const projectAccess = async (req, res, next) => {
  try {
    const projectId =
      req.params.projectId || req.params.id || req.body.projectId || req.query.projectId;

    // Admin users may access aggregate endpoints that do not carry a projectId.
    if (req.user && ADMIN_ROLES.has(req.user.role) && !projectId) {
      return next();
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required for access verification."
      });
    }

    // 1. Allow ADMIN users unconditionally
    if (req.user && ADMIN_ROLES.has(req.user.role)) {
      return next();
    }

    const userId = req.user?._id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User is not authenticated."
      });
    }

    // 2. Check direct project relationships kept for backward compatibility
    const project = await Project.findById(projectId).select(projectRoleFields.join(" ") + " materials.supplier");
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found."
      });
    }

    if (hasLegacyProjectAccess(project, userId)) return next();

    // 3. Check ProjectMember for an Accepted membership record
    const membership = await ProjectMember.findOne({
      projectId,
      userId,
      status: "Accepted"
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not a member of this project."
      });
    }

    // Attach membership to request for downstream use
    req.projectMembership = membership;
    next();
  } catch (err) {
    console.error("Project Access Middleware Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Server error during project access check.",
      error: err.message
    });
  }
};
