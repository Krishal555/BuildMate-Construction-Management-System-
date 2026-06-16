/**
 * Centralized Permissions Map for BuildMate
 * Single source of truth for all role-based access control.
 */

export const ROLES = {
  ADMIN: "admin",
  ENGINEER: "engineer",
  CONTRACTOR: "contractor",
  SUPPLIER: "supplier",
  CLIENT: "client",
};

export const permissions = {
  // Admin has all permissions
  [ROLES.ADMIN]: ["*"],

  // Owner-level permissions (for project owners)
  owner: [
    "project:read",
    "project:update",
    "project:delete",
    "project:invite",
    "project:collaborator:manage",
    "boq:read",
    "boq:write",
    "boq:approve",
    "legal:read",
    "legal:write",
    "legal:approve",
    "survey:read",
    "survey:write",
    "survey:approve",
    "permit:read",
    "permit:write",
    "permit:approve",
    "inspection:read",
    "inspection:write",
    "inspection:approve",
    "completion:read",
    "completion:write",
    "completion:signoff",
    "completion:issue",
    "material:read",
    "material:write",
    "procurement:read",
    "procurement:write",
    "procurement:approve",
    "chat:read",
    "chat:write",
    "task:read",
    "task:write",
    "risk:read",
    "risk:write",
    "report:read",
  ],

  [ROLES.ENGINEER]: [
    "project:read",
    "project:create",
    "project:update",
    "project:delete",
    "project:invite",
    "boq:read",
    "boq:write",
    "legal:read",
    "legal:write",
    "legal:approve",
    "survey:read",
    "survey:write",
    "survey:approve",
    "permit:read",
    "permit:write",
    "permit:approve",
    "inspection:read",
    "inspection:write",
    "inspection:approve",
    "completion:read",
    "completion:write",
    "completion:signoff",
    "material:read",
    "material:write",
    "procurement:read",
    "procurement:write",
    "chat:read",
    "chat:write",
    "task:read",
    "task:write",
    "risk:read",
    "risk:write",
    "report:read",
    "estimator:read",
    "estimator:write",
    "gantt:read",
    "gantt:write",
  ],

  [ROLES.CONTRACTOR]: [
    "project:read",
    "project:create",
    "project:update",
    "project:delete",
    "project:invite",
    "boq:read",
    "boq:write",
    "legal:read",
    "legal:write",
    "legal:approve",
    "survey:read",
    "survey:write",
    "permit:read",
    "permit:write",
    "inspection:read",
    "inspection:write",
    "completion:read",
    "completion:write",
    "material:read",
    "material:write",
    "procurement:read",
    "procurement:write",
    "chat:read",
    "chat:write",
    "task:read",
    "task:write",
    "risk:read",
    "risk:write",
    "report:read",
    "gantt:read",
    "gantt:write",
    "estimator:read",
    "estimator:write",
  ],

  [ROLES.SUPPLIER]: [
    "project:read",
    "material:read",
    "material:write",
    "procurement:read",
    "procurement:write",
    "chat:read",
    "chat:write",
    "report:read",
    "supplier:pricing",
    "supplier:catalog",
  ],

  [ROLES.CLIENT]: [
    "project:read",
    "boq:read",
    "legal:read",
    "survey:read",
    "permit:read",
    "inspection:read",
    "completion:read",
    "material:read",
    "procurement:read",
    "chat:read",
    "chat:write",
    "report:read",
    "task:read",
    "risk:read",
  ],
};

/**
 * Check if a role has a specific permission.
 * Admin role has all permissions (*).
 */
export const hasPermission = (role, permission) => {
  if (!role || !permission) return false;
  const normalizedRole = role.toLowerCase();
  if (normalizedRole === ROLES.ADMIN) return true;
  const rolePermissions = permissions[normalizedRole];
  if (!rolePermissions) return false;
  // Check owner permissions
  if (rolePermissions.includes("*")) return true;
  return rolePermissions.includes(permission);
};

/**
 * Middleware factory: authorize(permission)
 * Usage: router.post("/endpoint", auth, authorize("boq:write"), controller)
 */
export const authorize = (permission) => {
  return (req, res, next) => {
    try {
      const role = req.user?.role || "";
      if (!hasPermission(role, permission)) {
        return res.status(403).json({
          success: false,
          message: `Forbidden: Insufficient permissions. Required: ${permission}`,
        });
      }
      next();
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Authorization check failed",
        error: err.message,
      });
    }
  };
};

/**
 * Helper to check if a user is a direct stakeholder in a project.
 * Supports both `owner` and legacy `user` fields.
 */
export const isProjectStakeholder = (project, userId) => {
  if (!project || !userId) return false;
  const id = userId.toString();
  return (
    (project.owner || project.user)?.toString() === id ||
    (Array.isArray(project.clients) && project.clients.some((c) => c?.toString() === id)) ||
    (Array.isArray(project.engineers) && project.engineers.some((e) => e?.toString() === id)) ||
    (Array.isArray(project.assignedContractors) && project.assignedContractors.some((c) => c?.toString() === id))
  );
};

/**
 * Get allowed modes for a user.
 */
export const getAllowedUserModes = (user) => {
  const allowed = ["client"];
  if (user?.verified && user?.role && user.role !== "client") {
    allowed.push(user.role);
  }
  return allowed;
};
