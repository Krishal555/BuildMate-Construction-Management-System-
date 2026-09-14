import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";

const ADMIN_ROLES = new Set(["admin", "ADMIN"]);

const BLOCKED_STATUSES = ["Pending", "pending", "Rejected", "rejected", "removed", "expired", "cancelled"];

export const buildProjectMembershipQuery = async (user) => {
  const userId = user?._id || user?.userId;
  if (!userId) return { _id: null };

  // Admins have access to all projects
  if (ADMIN_ROLES.has(user.role)) return {};

  // Only gather accepted ProjectMember records
  const memberships = await ProjectMember.find({
    userId,
    status: "Accepted",
  }).select("projectId").lean();

  const memberProjectIds = memberships.map((m) => m.projectId).filter(Boolean);

  // Build query that includes ownership and membership IDs
  return {
    $or: [
      { _id: { $in: memberProjectIds } },
    ],
  };
};

/**
 * Middleware to control access to projects.
 * Access is allowed ONLY if:
 *   1. User is ADMIN
 *   2. User has an Accepted record in ProjectMember for this project
 *   3. User is the project owner (project.owner or project.user)
 *
 * All other statuses (pending, rejected, removed, expired, cancelled) are BLOCKED.
 */
export const projectAccess = async (req, res, next) => {
  try {
    const projectId = req.params?.projectId || req.params?.id || req.body?.projectId || req.query?.projectId;

    // Admin users may access aggregate endpoints that do not carry a projectId.
    if (req.user && ADMIN_ROLES.has(req.user.role) && !projectId) {
      return next();
    }

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required for access verification.",
      });
    }

    // Admins have unconditional access
    if (req.user && ADMIN_ROLES.has(req.user.role)) {
      return next();
    }

    const userId = req.user?._id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    // Load the project to check ownership
    const project = await Project.findById(projectId).select("_id owner user").lean();
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    // Owner bypass (owner always has access)
    const ownerId = (project.owner || project.user)?.toString();
    if (ownerId === userId.toString()) {
      req.projectRole = "owner";
      return next();
    }

    // Check ProjectMember with Accepted status only
    const membership = await ProjectMember.findOne({
      projectId,
      userId,
      status: "Accepted",
    }).select("userId projectId roleInProject").lean();

    if (membership) {
      req.projectMembership = membership;
      req.projectRole = membership.roleInProject; // e.g. "contractor", "engineer", "supplier", "client"
      return next();
    }

    // Deny access for any other status or non-membership
    return res.status(403).json({
      success: false,
      message: "Forbidden: You do not have active access to this project.",
    });
  } catch (err) {
    console.error("Project Access Middleware Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Server error during project access check.",
      error: err.message,
    });
  }
};
