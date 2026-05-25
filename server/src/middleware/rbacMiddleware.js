import Role from "../models/Role.js";

export const ROLES = {
  CLIENT: "client",
  SUPPLIER: "supplier",
  ENGINEER: "engineer",
  CONTRACTOR: "contractor",
  ADMIN: "admin",
};

const PERMISSIONS = {
  "project:read": [ROLES.CLIENT, ROLES.SUPPLIER, ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "project:create": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "project:update": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "project:delete": [ROLES.ADMIN],
  "project:invite": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "project:document": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "project:procurement": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "supplier:pricing": [ROLES.SUPPLIER, ROLES.ADMIN],
  "boq:read": [ROLES.CLIENT, ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "boq:write": [ROLES.ENGINEER, ROLES.CONTRACTOR, ROLES.ADMIN],
  "admin:manage": [ROLES.ADMIN],
};

export const requirePermission = (permission) => (req, res, next) => {
  if (req.user?.role === ROLES.ADMIN) return next();

  const role = req.user?.activeMode || req.user?.role;
  const allowed = PERMISSIONS[permission] || [];

  if (!role || !allowed.includes(role)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Insufficient permissions.",
    });
  }

  next();
};

export const requireAnyRole = (...roles) => (req, res, next) => {
  if (!req.user?.role || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Insufficient role.",
    });
  }

  next();
};

export const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      // Super admin has all permissions
      if (req.user.role === "admin") {
        return next();
      }

      // Regular admin check
      if (req.user.role === "admin") {
        return next();
      }

      // Custom role check
      if (req.user.customRole) {
        const role = await Role.findById(req.user.customRole).populate("permissions");

        if (role && role.permissions) {
          const hasPermission = role.permissions.some((perm) => perm.name === requiredPermission);

          if (hasPermission) {
            return next();
          }
        }
      }

      return res.status(403).json({
        success: false,
        message: "Insufficient permissions for this action",
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Permission check failed",
        error: err.message,
      });
    }
  };
};

export const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "This action requires admin access",
    });
  }
  next();
};
