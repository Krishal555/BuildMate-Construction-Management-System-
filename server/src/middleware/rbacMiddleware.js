import Role from "../models/Role.js";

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
