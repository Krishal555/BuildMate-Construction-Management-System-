/**
 * Legacy RBAC middleware — delegates to the centralized permissions system.
 * Kept for backward compatibility; all NEW code should import from
 * `utils/permissions.js` directly.
 */
import { authorize, hasPermission } from "../utils/permissions.js";

export const forbidden = (res) => res.status(403).json({ success: false, message: "Forbidden: insufficient permissions" });

const getRole = (req) => {
  if (!req || !req.user) return null;
  return (req.user.role || "").toString().toLowerCase();
};

export const requireAdmin = (req, res, next) => {
  const role = getRole(req);
  if (role === "admin") return next();
  return forbidden(res);
};

export const requireContractorOrEngineer = (req, res, next) => {
  const role = getRole(req);
  if (role === "admin" || role === "contractor" || role === "engineer") return next();
  return forbidden(res);
};

export const requireSupplier = (req, res, next) => {
  const role = getRole(req);
  if (role === "admin" || role === "supplier") return next();
  return forbidden(res);
};

export const requireClient = (req, res, next) => {
  const role = getRole(req);
  if (role === "admin" || role === "client") return next();
  return forbidden(res);
};

export const requireAssignedProject = (req, res, next) => {
  const role = getRole(req);
  if (role === "admin") return next();

  const projectId = req.params.projectId || req.params.id || req.body?.projectId || req.query?.projectId;
  if (!projectId) return forbidden(res);

  if (req.projectMembership) return next();

  if (Array.isArray(req.user?.assignedProjects)) {
    const found = req.user.assignedProjects.map(String).includes(String(projectId));
    if (found) return next();
  }

  return forbidden(res);
};

export default {
  requireAdmin,
  requireContractorOrEngineer,
  requireSupplier,
  requireClient,
  requireAssignedProject,
};
