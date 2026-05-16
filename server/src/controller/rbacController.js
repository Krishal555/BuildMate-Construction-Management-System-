import Role from "../models/Role.js";
import Permission from "../models/Permission.js";

// ROLE MANAGEMENT

export const createRole = async (req, res) => {
  try {
    const { name, displayName, description, permissions } = req.body;

    const roleExists = await Role.findOne({ name: name.toLowerCase() });
    if (roleExists) {
      return res.status(400).json({
        success: false,
        message: "Role with this name already exists",
      });
    }

    const role = new Role({
      name: name.toLowerCase(),
      displayName,
      description,
      permissions: permissions || [],
      isSystem: false,
    });

    await role.save();
    await role.populate("permissions");

    res.status(201).json({
      success: true,
      message: "Role created successfully",
      role,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to create role",
      error: err.message,
    });
  }
};

export const getRoles = async (req, res) => {
  try {
    const { search, isActive } = req.query;
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { displayName: { $regex: search, $options: "i" } },
      ];
    }

    if (isActive !== undefined) {
      query.isActive = isActive === "true";
    }

    const roles = await Role.find(query)
      .populate("permissions")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      roles,
      total: roles.length,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch roles",
      error: err.message,
    });
  }
};

export const getRoleById = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id).populate("permissions");

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    res.json({
      success: true,
      role,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch role",
      error: err.message,
    });
  }
};

export const updateRole = async (req, res) => {
  try {
    const { displayName, description, permissions, isActive } = req.body;
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    if (role.isSystem) {
      return res.status(403).json({
        success: false,
        message: "System roles cannot be modified",
      });
    }

    if (displayName) role.displayName = displayName;
    if (description !== undefined) role.description = description;
    if (permissions) role.permissions = permissions;
    if (isActive !== undefined) role.isActive = isActive;

    await role.save();
    await role.populate("permissions");

    res.json({
      success: true,
      message: "Role updated successfully",
      role,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update role",
      error: err.message,
    });
  }
};

export const deleteRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    if (role.isSystem) {
      return res.status(403).json({
        success: false,
        message: "System roles cannot be deleted",
      });
    }

    await Role.deleteOne({ _id: req.params.id });

    res.json({
      success: true,
      message: "Role deleted successfully",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to delete role",
      error: err.message,
    });
  }
};

// PERMISSION MANAGEMENT

export const createPermission = async (req, res) => {
  try {
    const { name, displayName, description, module, action } = req.body;

    const permExists = await Permission.findOne({ name: name.toLowerCase() });
    if (permExists) {
      return res.status(400).json({
        success: false,
        message: "Permission with this name already exists",
      });
    }

    const permission = new Permission({
      name: name.toLowerCase(),
      displayName,
      description,
      module,
      action,
    });

    await permission.save();

    res.status(201).json({
      success: true,
      message: "Permission created successfully",
      permission,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to create permission",
      error: err.message,
    });
  }
};

export const getPermissions = async (req, res) => {
  try {
    const { module, action } = req.query;
    let query = {};

    if (module) query.module = module;
    if (action) query.action = action;

    const permissions = await Permission.find(query).sort({ module: 1, action: 1 });

    res.json({
      success: true,
      permissions,
      total: permissions.length,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch permissions",
      error: err.message,
    });
  }
};

export const assignPermissionsToRole = async (req, res) => {
  try {
    const { roleId, permissionIds } = req.body;

    const role = await Role.findById(roleId);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found",
      });
    }

    role.permissions = permissionIds;
    await role.save();
    await role.populate("permissions");

    res.json({
      success: true,
      message: "Permissions assigned successfully",
      role,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to assign permissions",
      error: err.message,
    });
  }
};
