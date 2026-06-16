import Tenant from "../models/Tenant.js";
import User from "../models/User.js";
import AuditLogs from "../models/AuditLogs.js";

export const createTenant = async (req, res) => {
  try {
    const { name, email, phone, address, city, country, registrationNumber, taxId, adminId, userLimit, projectLimit } = req.body;

    const tenantExists = await Tenant.findOne({ email: email.toLowerCase() });
    if (tenantExists) {
      return res.status(400).json({
        success: false,
        message: "Tenant with this email already exists",
      });
    }

    const admin = await User.findById(adminId);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin user not found",
      });
    }

    const tenant = new Tenant({
      name,
      email: email.toLowerCase(),
      phone,
      address,
      city,
      country,
      registrationNumber,
      taxId,
      admin: adminId,
      users: [adminId],
      userLimit: userLimit || 10,
      projectLimit: projectLimit || 5,
      subscription: {
        plan: "starter",
        status: "active",
        startDate: new Date(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        autoRenewal: true,
      },
    });

    await tenant.save();
    await tenant.populate("admin users");

    await AuditLogs.create({
      userId: req.user._id,
      action: "TENANT_CREATED",
      targetId: tenant._id,
      details: {
        name: tenant.name,
        email: tenant.email,
      },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: "Tenant created successfully",
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to create tenant",
      error: err.message,
    });
  }
};

export const getTenants = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (status) query.status = status;

    const tenants = await Tenant.find(query)
      .populate("admin users")
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await Tenant.countDocuments(query);

    res.json({
      success: true,
      tenants,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tenants",
      error: err.message,
    });
  }
};

export const getTenantById = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id).populate("admin users");

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    res.json({
      success: true,
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tenant",
      error: err.message,
    });
  }
};

export const updateTenant = async (req, res) => {
  try {
    const { name, email, phone, address, city, country, registrationNumber, taxId, userLimit, projectLimit, features } = req.body;

    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    if (name) tenant.name = name;
    if (email) tenant.email = email.toLowerCase();
    if (phone) tenant.phone = phone;
    if (address) tenant.address = address;
    if (city) tenant.city = city;
    if (country) tenant.country = country;
    if (registrationNumber) tenant.registrationNumber = registrationNumber;
    if (taxId) tenant.taxId = taxId;
    if (userLimit) tenant.userLimit = userLimit;
    if (projectLimit) tenant.projectLimit = projectLimit;
    if (features) tenant.features = features;

    await tenant.save();
    await tenant.populate("admin users");

    res.json({
      success: true,
      message: "Tenant updated successfully",
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to update tenant",
      error: err.message,
    });
  }
};

export const suspendTenant = async (req, res) => {
  try {
    const { reason } = req.body;
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    tenant.status = "suspended";
    tenant.isSuspended = true;
    tenant.suspensionReason = reason;
    tenant.suspensionDate = new Date();
    await tenant.save();

    await AuditLogs.create({
      userId: req.user._id,
      action: "TENANT_SUSPENDED",
      targetId: tenant._id,
      details: {
        name: tenant.name,
        reason: reason || "No reason provided",
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Tenant suspended successfully",
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to suspend tenant",
      error: err.message,
    });
  }
};

export const activateTenant = async (req, res) => {
  try {
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    tenant.status = "active";
    tenant.isSuspended = false;
    tenant.suspensionReason = null;
    await tenant.save();

    await AuditLogs.create({
      userId: req.user._id,
      action: "TENANT_ACTIVATED",
      targetId: tenant._id,
      details: {
        name: tenant.name,
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Tenant activated successfully",
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to activate tenant",
      error: err.message,
    });
  }
};

export const upgradeTenantSubscription = async (req, res) => {
  try {
    const { plan, amount } = req.body;
    const tenant = await Tenant.findById(req.params.id);

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: "Tenant not found",
      });
    }

    const validPlans = { starter: 10, professional: 50, enterprise: 100 };

    if (!validPlans[plan]) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan",
      });
    }

    tenant.subscription.plan = plan;
    tenant.subscription.amount = amount;
    tenant.subscription.startDate = new Date();
    tenant.subscription.endDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    tenant.userLimit = validPlans[plan];

    await tenant.save();

    await AuditLogs.create({
      userId: req.user._id,
      action: "SUBSCRIPTION_UPGRADED",
      targetId: tenant._id,
      details: {
        name: tenant.name,
        plan,
        amount,
      },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Subscription upgraded successfully",
      tenant,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to upgrade subscription",
      error: err.message,
    });
  }
};

export const getTenantStats = async (req, res) => {
  try {
    const totalTenants = await Tenant.countDocuments();
    const activeTenants = await Tenant.countDocuments({ status: "active" });
    const suspendedTenants = await Tenant.countDocuments({ status: "suspended" });

    const tenantsByPlan = await Tenant.aggregate([
      {
        $group: {
          _id: "$subscription.plan",
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      success: true,
      stats: {
        totalTenants,
        activeTenants,
        suspendedTenants,
        tenantsByPlan,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tenant stats",
      error: err.message,
    });
  }
};
