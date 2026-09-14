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

// ─── Permission Constants ────────────────────────────────────────────────────
export const PERMISSIONS = {
  // Project
  PROJECT_READ: "project:read",
  PROJECT_CREATE: "project:create",
  PROJECT_UPDATE: "project:update",
  PROJECT_DELETE: "project:delete",
  PROJECT_INVITE: "project:invite",
  PROJECT_COLLABORATOR_MANAGE: "project:collaborator:manage",

  // Tasks
  TASK_CREATE: "task:create",
  TASK_UPDATE: "task:update",
  TASK_DELETE: "task:delete",
  TASK_READ: "task:read",

  // Procurement
  PROCUREMENT_CREATE: "procurement:create",
  PROCUREMENT_UPDATE: "procurement:update",
  PROCUREMENT_DELETE: "procurement:delete",
  PROCUREMENT_READ: "procurement:read",

  // Documents
  DOCUMENT_CREATE: "document:create",
  DOCUMENT_UPDATE: "document:update",
  DOCUMENT_DELETE: "document:delete",
  DOCUMENT_READ: "document:read",
  DOCUMENT_APPROVE: "document:approve",
  DOCUMENT_REJECT: "document:reject",

  // Collaborators
  COLLABORATOR_REMOVE: "collaborator:remove",

  // Supplier
  SUPPLIER_HIDE_PROJECT: "supplier:hide_project",

  // Legacy aliases (kept for backward compat)
  PROJECT_WRITE: "project:write",
  MATERIAL_READ: "material:read",
  MATERIAL_WRITE: "material:write",
};

export const permissions = {
  // Admin has all permissions
  [ROLES.ADMIN]: ["*"],

  // Owner-level permissions (for project owners)
  owner: [
    "project:read", "project:write", "project:create", "project:update",
    "project:delete", "project:invite", "project:collaborator:manage",
    "task:read", "task:create", "task:update", "task:delete",
    "procurement:read", "procurement:create", "procurement:update", "procurement:delete",
    "document:read", "document:create", "document:update", "document:delete",
    "document:approve", "document:reject",
    "collaborator:remove",
    "boq:read", "boq:write", "boq:approve",
    "legal:read", "legal:write", "legal:approve",
    "survey:read", "survey:write", "survey:approve",
    "permit:read", "permit:write", "permit:approve",
    "inspection:read", "inspection:write", "inspection:approve",
    "completion:read", "completion:write", "completion:signoff", "completion:issue",
    "material:read", "material:write",
    "chat:read", "chat:write",
    "risk:read", "risk:write",
    "report:read",
  ],

  [ROLES.ENGINEER]: [
    "project:read", "project:write", "project:create", "project:update",
    "project:invite",
    "task:read", "task:create", "task:update", "task:delete",
    "procurement:read", "procurement:create", "procurement:update", "procurement:delete",
    "document:read", "document:create", "document:update", "document:delete",
    "boq:read", "boq:write",
    "legal:read", "legal:write", "legal:approve",
    "survey:read", "survey:write", "survey:approve",
    "permit:read", "permit:write", "permit:approve",
    "inspection:read", "inspection:write", "inspection:approve",
    "completion:read", "completion:write", "completion:signoff",
    "material:read", "material:write",
    "chat:read", "chat:write",
    "risk:read", "risk:write",
    "report:read",
    "estimator:read", "estimator:write",
    "gantt:read", "gantt:write",
  ],

  [ROLES.CONTRACTOR]: [
    "project:read", "project:write", "project:create", "project:update",
    "project:invite",
    "task:read", "task:create", "task:update", "task:delete",
    "procurement:read", "procurement:create", "procurement:update", "procurement:delete",
    "document:read", "document:create", "document:update", "document:delete",
    "collaborator:remove",
    "boq:read", "boq:write",
    "legal:read", "legal:write", "legal:approve",
    "survey:read", "survey:write",
    "permit:read", "permit:write",
    "inspection:read", "inspection:write",
    "completion:read", "completion:write",
    "material:read", "material:write",
    "chat:read", "chat:write",
    "risk:read", "risk:write",
    "report:read",
    "gantt:read", "gantt:write",
    "estimator:read", "estimator:write",
  ],

  [ROLES.SUPPLIER]: [
    "project:read",
    "document:read",
    "procurement:read",
    "material:read", "material:write",
    "chat:read", "chat:write",
    "report:read",
    "supplier:pricing", "supplier:catalog",
    "supplier:hide_project",
  ],

  [ROLES.CLIENT]: [
    "project:read",
    "task:read",
    "procurement:read",
    "document:read",
    "document:approve",
    "document:reject",
    "boq:read",
    "legal:read",
    "survey:read",
    "permit:read",
    "inspection:read",
    "completion:read",
    "material:read",
    "chat:read", "chat:write",
    "risk:read",
    "report:read",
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
  if (rolePermissions.includes("*")) return true;
  return rolePermissions.includes(permission);
};

/**
 * Middleware factory: authorize(permission)
 * When inside a project context (req.projectRole is set by projectAccessMiddleware),
 * permissions are checked against the project role instead of the system role.
 */
export const authorize = (permission) => {
  return (req, res, next) => {
    try {
      const role = req.projectRole || req.user?.role || "";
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
 * hasProjectPermission(permission) — project-scoped RBAC middleware.
 * Must be used AFTER projectAccess middleware (which sets req.projectRole).
 *
 * Checks:
 *  1. User is authenticated
 *  2. Invitation is accepted (req.projectRole is set — enforced by projectAccess)
 *  3. Role has the required permission
 *  4. Prevents privilege escalation (supplier/client cannot write)
 */
export const hasProjectPermission = (permission) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized: Not authenticated." });
      }

      // Admin bypass
      if (req.user.role === "admin") return next();

      // projectRole must be set by projectAccess middleware (means invitation is Accepted)
      const projectRole = req.projectRole;
      if (!projectRole) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: No active project membership.",
        });
      }

      if (!hasPermission(projectRole, permission)) {
        return res.status(403).json({
          success: false,
          message: `Forbidden: '${projectRole}' role cannot perform '${permission}'.`,
        });
      }

      next();
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Permission check failed",
        error: err.message,
      });
    }
  };
};

/**
 * Helper to check if a user is a direct stakeholder in a project.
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
