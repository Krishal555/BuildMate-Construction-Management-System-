import BOQEstimate from "../models/BOQEstimate.js";
import Project from "../models/Project.js";
import Material from "../models/Material.js";
import SupplierCatalog from "../models/SupplierCatalog.js";
import { notifyUsers } from "../utils/notifications.js";
import { advanceLifecycle, rejectPhase } from "../utils/lifecycleHelper.js";

const resolveBOQItemsWithTenantPricing = async (projectId, tenantId, items) => {
  if (!Array.isArray(items)) return [];

  const resolved = [];
  for (const item of items) {
    const materialName = item.name?.trim();
    let material = null;

    if (item.materialId) {
      material = await Material.findById(item.materialId).select("_id");
    }

    if (!material && materialName) {
      material = await Material.findOne({
        name: materialName,
        $or: [
          { projectId },
          { projectId: { $exists: false } },
        ],
      }).select("_id");
    }

    if (!material) {
      throw new Error(`Unable to resolve material for BOQ item '${materialName || item.materialId || "unknown"}'`);
    }

    const latestPrice = await SupplierCatalog.findOne({
      tenantId,
      materialId: material._id,
      availability: true,
    })
      .sort({ updatedAt: -1 })
      .select("price");

    if (!latestPrice) {
      throw new Error(`No latest supplier price found for '${materialName || item.materialId || "material"}' under tenant ${tenantId}`);
    }

    resolved.push({
      ...item,
      rate: Number(latestPrice.price),
      quantity: Number(item.quantity || 0),
    });
  }

  return resolved;
};

// ─── Role-based rules ──────────────────────────────────────────────────────────
// Create / edit BOQ items: admin, engineer, contractor
// Approve BOQ: admin, engineer, contractor
// View (including totals): all stakeholders (clients are read-only)

const CAN_EDIT = ["admin", "engineer", "contractor"];
const CAN_APPROVE = ["admin", "engineer", "contractor"];

const isStakeholder = (project, userId) => {
  const id = userId.toString();
  return (
    (project.owner || project.user)?.toString() === id ||
    project.clients?.some((c) => c?.toString() === id) ||
    project.engineers?.some((e) => e?.toString() === id) ||
    project.assignedContractors?.some((c) => c?.toString() === id)
  );
};

// ─── POST /api/boq —— Create or upsert BOQ ───────────────────────────────────
export const createBOQ = async (req, res) => {
  try {
    const { projectId, title, items, notes, tenantId } = req.body;
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_EDIT.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only engineers, contractors, or admins can create BOQ.",
      });
    }

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    // Upsert — one BOQ per project
    let resolvedItems = undefined;
    if (items) {
      if (!tenantId) {
        // Use simple pricing without tenant: take rate directly from items if available
        resolvedItems = items.map((item) => ({
          ...item,
          rate: Number(item.rate || 0),
          quantity: Number(item.quantity || 0),
        }));
      } else {
        resolvedItems = await resolveBOQItemsWithTenantPricing(projectId, tenantId, items);
      }
    }

    let boq = await BOQEstimate.findOne({ projectId });
    if (boq) {
      boq.title = title || boq.title;
      boq.items = resolvedItems || boq.items;
      boq.notes = notes;
      boq.estimatedBudget = project.budget || 0;
      if (boq.status === "approved") boq.status = "draft"; // reopen if editing
    } else {
      boq = new BOQEstimate({
        projectId,
        createdBy: userId,
        title: title || "Project BOQ",
        items: resolvedItems || [],
        estimatedBudget: project.budget || 0,
        notes,
      });
    }

    await boq.save(); // pre-save hook recalculates all totals
    res.status(201).json({ success: true, data: boq });
  } catch (error) {
    console.error("createBOQ:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── GET /api/boq?projectId=X ────────────────────────────────────────────────
export const getBOQ = async (req, res) => {
  try {
    const { projectId } = req.query;
    const role = req.user.role;

    if (role !== "admin" && !req.projectMembership && req.projectRole !== "owner") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you are not a member of this project.",
      });
    }

    const query = projectId ? { projectId } : {};
    const boqs = await BOQEstimate.find(query)
      .populate("createdBy", "name email role")
      .populate("approvedBy", "name email role")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: boqs });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/boq/:id —— Update BOQ items (auto-recalculates via pre-save) ───
// Roles: admin, engineer, contractor (not if approved)
export const updateBOQ = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_EDIT.includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const boq = await BOQEstimate.findById(req.params.id);
    if (!boq) return res.status(404).json({ success: false, message: "BOQ not found" });

    const project = await Project.findById(boq.projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    if (boq.status === "approved" && role !== "admin") {
      return res.status(400).json({ success: false, message: "Cannot edit an approved BOQ. Ask admin to unlock." });
    }

    const { items, title, notes, status, tenantId } = req.body;
    if (title) boq.title = title;
    if (items) {
      if (!tenantId) {
        // Use simple pricing without tenant
        boq.items = items.map((item) => ({
          ...item,
          rate: Number(item.rate || 0),
          quantity: Number(item.quantity || 0),
        }));
      } else {
        boq.items = await resolveBOQItemsWithTenantPricing(boq.projectId, tenantId, items);
      }
    }
    if (notes !== undefined) boq.notes = notes;
    if (status && CAN_APPROVE.includes(role)) boq.status = status;

    // Sync estimatedBudget from project
    if (project) boq.estimatedBudget = project.budget || 0;

    await boq.save(); // pre-save hook recalculates
    res.status(200).json({ success: true, data: boq });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── PUT /api/boq/:id/approve —— Approve / finalize BOQ ──────────────────────
// Roles: admin, engineer, contractor
export const approveBOQ = async (req, res) => {
  try {
    const { status, notes } = req.body; // "approved" or "finalized"
    const userId = req.user._id;
    const role = req.user.role;

    if (!CAN_APPROVE.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only admins, engineers, or contractors can approve BOQ.",
      });
    }

    const boq = await BOQEstimate.findById(req.params.id);
    if (!boq) return res.status(404).json({ success: false, message: "BOQ not found" });

    const project = await Project.findById(boq.projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }

    boq.status = status || "approved";
    boq.approvedBy = userId;
    boq.approvedAt = new Date();
    if (notes) boq.notes = notes;
    await boq.save();

    // Advance lifecycle
    if (boq.status === "approved") {
      await advanceLifecycle(boq.projectId, "boq_estimation");

      // Sync grandTotal to project budget if accepted as official estimate
      await Project.findByIdAndUpdate(boq.projectId, { budget: boq.grandTotal });
    }

    if (project) {
      const recipients = [
        boq.createdBy,
        project.user,
        ...(project.engineers || []),
        ...(project.clients || []),
        ...(project.assignedContractors || []),
      ].filter((id) => id && id.toString() !== userId.toString());
      await notifyUsers(
        recipients,
        "BOQ / Cost Estimate Approved ✅",
        `The Bill of Quantities for "${project.title}" has been approved. Grand Total: NPR ${boq.grandTotal?.toLocaleString()}.`,
        "SUCCESS",
        { projectId: project._id, event: "BOQ_APPROVED" }
      );
    }

    res.status(200).json({ success: true, data: boq });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

// ─── DELETE /api/boq/:id ──────────────────────────────────────────────────────
export const deleteBOQ = async (req, res) => {
  try {
    const role = req.user.role;
    const userId = req.user._id;
    if (!["admin", "engineer", "contractor"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const boq = await BOQEstimate.findById(req.params.id);
    if (!boq) return res.status(404).json({ success: false, message: "BOQ not found" });
    const project = await Project.findById(boq.projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    if (role !== "admin" && !isStakeholder(project, userId)) {
      return res.status(403).json({ success: false, message: "Forbidden: Not a project stakeholder." });
    }
    await boq.deleteOne();
    res.status(200).json({ success: true, message: "BOQ deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};
