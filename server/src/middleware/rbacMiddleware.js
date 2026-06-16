/**
 * Legacy RBAC middleware (v2) — delegates to centralized permissions system.
 * Kept for backward compatibility.
 */
import { hasPermission, authorize as newAuthorize } from "../utils/permissions.js";

export const ROLES = {
  CLIENT: "client",
  SUPPLIER: "supplier",
  ENGINEER: "engineer",
  CONTRACTOR: "contractor",
  ADMIN: "admin",
};

export const requirePermission = (permission) => (req, res, next) => {
  if (!req.user?.role) {
    return res.status(403).json({ success: false, message: "Forbidden: Insufficient permissions." });
  }
  if (!hasPermission(req.user.role, permission)) {
    return res.status(403).json({ success: false, message: "Forbidden: Insufficient permissions." });
  }
  next();
};

export const requireAnyRole = (...roles) => (req, res, next) => {
  if (!req.user?.role || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: "Forbidden: Insufficient role." });
  }
  next();
};

export const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      if (req.user.role === "admin") return next();
      if (req.user.role === "admin") return next();
      if (req.user.customRole) {
        const Role = (await import("../models/Role.js")).default;
        const role = await Role.findById(req.user.customRole).populate("permissions");
        if (role && role.permissions) {
          const hasPerm = role.permissions.some((perm) => perm.name === requiredPermission);
          if (hasPerm) return next();
        }
      }
      return res.status(403).json({ success: false, message: "Insufficient permissions for this action" });
    } catch (err) {
      return res.status(500).json({ success: false, message: "Permission check failed", error: err.message });
    }
  };
};

export const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "This action requires admin access" });
  }
  next();
};

export const validateModeSwitch = (req, res, next) => {
  const { mode } = req.body;
  if (!mode || typeof mode !== "string") {
    return res.status(400).json({ success: false, message: "Invalid request: 'mode' must be a non‑empty string." });
  }
  const desiredMode = mode.toLowerCase();
  const userRole = req.user?.role?.toLowerCase?.();
  if (desiredMode === ROLES.CLIENT) return next();
  if (userRole && desiredMode === userRole) return next();
  return res.status(403).json({ success: false, message: `Mode change to '${desiredMode}' is not allowed for role '${userRole || "unknown"}'.` });
};
