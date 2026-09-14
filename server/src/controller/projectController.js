import mongoose from "mongoose";
import Project from "../models/Project.js";
import Material from "../models/Material.js";
import User from "../models/User.js";
import { logActivity } from "../utils/logger.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import ProjectMember from "../models/ProjectMember.js";
import { sendEmail } from "../utils/sendEmail.js";
import { notifyUsers } from "../utils/notifications.js";
import { getProjectTeamIds } from "../utils/notifHelpers.js";
import { buildProjectMembershipQuery } from "../middleware/projectAccessMiddleware.js";
import {
  isProjectOwner,
  isProjectCollaborator,
  getCollaboratorRole,
  canViewProject,
  canEditProject,
  canDeleteProject,
  canManageCollaborators
} from "../utils/projectPermissions.js";

// GET /api/projects - Get projects belonging to user (or all if admin)
export const getProjects = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    let query;

    if (role === "admin") {
      query = {};
    } else {
      const memberships = await ProjectMember.find({
        userId,
        status: "Accepted",
      }).select("projectId").lean();
      const memberProjectIds = memberships.map((m) => m.projectId).filter(Boolean);

      const acceptedInvites = await ProjectInvitation.find({
        email: req.user.email,
        status: "Accepted",
      }).select("projectId").lean();
      const acceptedInviteIds = acceptedInvites.map((inv) => inv.projectId);

      query = {
        $or: [
          { owner: userId },
          { _id: { $in: [...memberProjectIds, ...acceptedInviteIds] } },
        ],
      };
    }

    // For suppliers: exclude projects they have hidden
    if (role === "supplier") {
      const { default: SupplierProjectVisibility } = await import("../models/SupplierProjectVisibility.js");
      const hidden = await SupplierProjectVisibility.find({
        supplierId: userId,
        hidden: true,
      }).select("projectId").lean();
      const hiddenIds = hidden.map((h) => h.projectId);
      if (hiddenIds.length > 0) {
        query = { $and: [query, { _id: { $nin: hiddenIds } }] };
      }
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      Project.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("clients", "name role profilePicture")
        .populate("engineers", "name role profilePicture")
        .populate("assignedContractors", "name email role profilePicture")
        .populate("user", "name role profilePicture"),
      Project.countDocuments(query),
    ]);

    res.json({ success: true, count: projects.length, total, page, limit, data: projects });
  } catch (err) {
    console.error("Error fetching projects:", err);
    res.status(500).json({ success: false, message: "Failed to fetch projects" });
  }
};

// GET single project
export const getProjectById = async (req, res) => {
  try {
    const role = req.user.role;
    const projectId = req.params.id;

    // projectAccess middleware has already verified admin, owner, assignee,
    // supplier, or accepted ProjectMember access for non-admin users.
    const accessQuery = { _id: projectId };

    const project = await Project.findOne(accessQuery)
      .populate("clients", "name email phone company role profilePicture")
      .populate("engineers", "name email phone company role profilePicture")
      .populate("assignedContractors", "name email role phone company profilePicture")
      .populate("user", "name email role profilePicture");

    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    // Fetch invitations to show confirmation status
    const invitations = await ProjectInvitation.find({ projectId }).select("email role status").lean();

    const projectObj = project.toObject();

    res.json({ success: true, data: { ...projectObj, invitations } });
  } catch (err) {
    console.error("Error fetching project:", err);
    res.status(500).json({ success: false, message: "Failed to fetch project" });
  }
};

const autoInviteStakeholder = async (projectId, role, userId) => {
  if (!userId) return;
  const targetUser = await User.findById(userId);
  if (!targetUser) return;

  const project = await Project.findById(projectId);
  if (!project) return;

  // 1. Check if user is already a confirmed member of the project in this role
  // Removed isAlreadyMember check here because the frontend expects stakeholders to be 
  // added to the project document immediately (so they show up as 'Pending' in the UI).
  // The existingInvite check below handles preventing duplicate invites.

  // 2. Check if an active (Accepted/Pending) invitation already exists
  const existingInvite = await ProjectInvitation.findOne({
    projectId,
    email: targetUser.email.toLowerCase(),
    role
  });

  if (existingInvite && (existingInvite.status === "Accepted" || existingInvite.status === "Pending")) {
    return; // Already invited or joined
  }

  const invitationCode = Math.floor(100000 + Math.random() * 900000).toString();
  const invitationToken = Math.random().toString(36).substring(2) + Date.now().toString(36);

  const invitation = await ProjectInvitation.findOneAndUpdate(
    { projectId, email: targetUser.email.toLowerCase(), role },
    {
      invitationCode,
      status: "Pending",
      invitationToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await ProjectMember.findOneAndUpdate(
    { projectId, userId: targetUser._id },
    { roleInProject: role, status: "Pending" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Notify the invited user via email and system notification
  try {
    const FRONTEND_URL = (process.env.FRONTEND_URL || "").replace(/\/+$|\s+/g, "");
    const frontendBase = FRONTEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
    if (!FRONTEND_URL && process.env.NODE_ENV === "production") {
      console.error("FRONTEND_URL is not configured in production. Join links may be invalid.");
    }

    const joinLink = frontendBase
      ? `${frontendBase}/join-project?token=${invitation.invitationToken}`
      : `/join-project?token=${invitation.invitationToken}`;

    await sendEmail(targetUser.email, "projectInvitation", {
      projectTitle: project.title,
      role,
      inviteCode: invitation.invitationCode,
      joinLink,
    });

    await notifyUsers(
      [targetUser._id],
      "Project Gateway Pending",
      `You have been invited to join "${project.title}" as a ${role.replace("_", " ")}. Respond in your Portal.`,
      "success",
      {
        projectId: project._id,
        event: "INVITATION_ALERT",
        senderId: project.user || null,
        metadata: {
          invitationId: invitation._id,
          role: role,
        },
      }
    );
  } catch (emailErr) {
    console.warn("Auto-invite comms failed (non-fatal):", emailErr.message);
  }
};

// CREATE project
export const createProject = async (req, res) => {
  try {
    const { clients, engineers, assignedContractors, ...createData } = req.body;

    if (createData.startDate === "") createData.startDate = null;
    if (createData.endDate === "") createData.endDate = null;
    if (createData.budget === "") createData.budget = 0;

    const clientIds = Array.isArray(clients) ? clients.filter(Boolean) : (clients ? [clients] : []);

    const project = await Project.create({
      ...createData,
      user: req.user._id,
      owner: req.user._id,
      ...(clientIds.length > 0 && { clients: clientIds }),
      ...(Array.isArray(engineers) && engineers.length > 0 && { engineers }),
      ...(Array.isArray(assignedContractors) && assignedContractors.length > 0 && { assignedContractors }),
    });

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: req.user._id },
      { roleInProject: req.user.role === "admin" ? "admin" : req.user.role, status: "Accepted" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const creatorId = req.user._id.toString();

    for (const clientId of clientIds) {
      if (clientId.toString() !== creatorId) {
        await autoInviteStakeholder(project._id, "client", clientId);
      }
    }

    if (Array.isArray(engineers)) {
      for (const engId of engineers) {
        if (engId && engId !== "" && engId.toString() !== creatorId) {
          await autoInviteStakeholder(project._id, "engineer", engId);
        }
      }
    }

    if (Array.isArray(assignedContractors)) {
      for (const contractorId of assignedContractors) {
        if (contractorId && contractorId !== "" && contractorId.toString() !== creatorId) {
          await autoInviteStakeholder(project._id, "contractor", contractorId);
        }
      }
    }

    await logActivity(req.user._id, "Project Created", `Project "${project.title}" was created.`, {
      projectId: project._id,
      ipAddress: req.ip,
      metadata: { title: project.title, budget: project.budget },
    });

    const populated = await Project.findById(project._id)
      .populate("user", "name")
      .populate("clients", "name")
      .populate("engineers", "name")
      .populate("assignedContractors", "name email role");

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    console.error("Error creating project:", err);
    res.status(500).json({ success: false, message: "Failed to create project" });
  }
};

// UPDATE project
export const updateProject = async (req, res) => {
  try {
    const { clients, engineers, assignedContractors, ...updateData } = req.body;

    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id } ;

    const clientIds = Array.isArray(clients) ? clients.filter(Boolean) : (clients ? [clients] : undefined);

    const stakeholderUpdates = {};
    if (clientIds !== undefined) stakeholderUpdates.clients = clientIds;
    if (Array.isArray(engineers)) stakeholderUpdates.engineers = engineers;
    if (assignedContractors !== undefined) stakeholderUpdates.assignedContractors = assignedContractors || [];

    const project = await Project.findOneAndUpdate(
      query,
      { $set: { ...updateData, ...stakeholderUpdates } },
      { new: true, runValidators: true }
    ).populate("user", "name")
      .populate("clients", "name")
      .populate("engineers", "name")
      .populate("assignedContractors", "name email role");

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found or unauthorized" });
    }

    const recipients = await getProjectTeamIds(project._id, req.user._id);

    if (recipients.length > 0) {
      await notifyUsers(
        recipients,
        "Project Updated",
        `[${project.title}] Details were updated by ${req.user.name}.`,
        "info",
        { projectId: project._id }
      );
    }

    const creatorId = req.user._id.toString();

    if (clientIds) {
      for (const clientId of clientIds) {
        if (clientId && clientId !== "" && clientId.toString() !== creatorId) {
          await autoInviteStakeholder(project._id, "client", clientId).catch(() => { });
        }
      }
    }
    if (Array.isArray(engineers)) {
      for (const engId of engineers) {
        if (engId && engId !== "" && engId.toString() !== creatorId) {
          await autoInviteStakeholder(project._id, "engineer", engId).catch(() => { });
        }
      }
    }

    if (Array.isArray(assignedContractors)) {
      for (const contractorId of assignedContractors) {
        if (contractorId && contractorId !== "" && contractorId.toString() !== creatorId) {
          await autoInviteStakeholder(project._id, "contractor", contractorId).catch(() => { });
        }
      }
    }

    res.json({ success: true, data: project });
  } catch (err) {
    console.error("Error updating project:", err);
    res.status(500).json({ success: false, message: "Failed to update project" });
  }
};

// DELETE project
export const deleteProject = async (req, res) => {
  try {
    // Owner (creator) or admin can delete the project
    const query = { _id: req.params.id };
    if (req.user.role !== "admin") {
      query.user = req.user._id;
    }

    const project = await Project.findOneAndDelete(query);

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found or unauthorized" });
    }

    // Notify stakeholders about project deletion
    const recipients = [
      ...(project.clients || []),
      ...(project.engineers || [])
    ].filter(id => id && id.toString() !== req.user._id.toString());

    await notifyUsers(
      recipients,
      "Project Deleted",
      `Project "${project.title}" has been deleted by the owner.`,
      "error"
    );

    await logActivity(req.user._id, "Project Deleted", `Project "${project.title}" was deleted.`, {
      projectId: project._id,
      ipAddress: req.ip,
      metadata: { title: project.title },
    });

    res.json({ success: false, message: "Project deleted successfully" });
  } catch (err) {
    console.error("Error deleting project:", err);
    res.status(500).json({ success: false, message: "Failed to delete project" });
  }
};

// --- Sub-resource: Materials ---

// GET /api/projects/:projectId/materials
export const getProjectMaterials = async (req, res) => {
  try {
    const query = {
      _id: req.params.projectId,
      $or: [
        { user: req.user._id },
        { clients: req.user._id },
        { engineers: req.user._id },
        { "materials.supplier": req.user._id }
      ]
    };

    const project = await Project.findOne(query)
      .populate("materials.material", "name unit code")
      .populate("materials.supplier", "name email company");

    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    res.json({ success: true, data: project.materials });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch project materials" });
  }
};

// POST /api/projects/:projectId/materials
export const addMaterialToProject = async (req, res) => {
  try {
    const { materialId, supplierId, quantity, unitPrice, notes } = req.body;

    const query = req.user.role === "admin"
      ? { _id: req.params.projectId }
      : {
        _id: req.params.projectId,
        $or: [
          { user: req.user._id },
          { engineers: req.user._id },
          { assignedContractors: req.user._id }
        ]
      };

    const [project, materialDoc, supplierDoc] = await Promise.all([
      Project.findOne(query),
      Material.findById(materialId),
      User.findById(supplierId)
    ]);

    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    if (!materialDoc) return res.status(404).json({ success: false, message: "Material not found" });
    if (!supplierDoc) return res.status(404).json({ success: false, message: "Supplier not found" });

    const totalCost = Number(quantity || 0) * Number(unitPrice || 0);

    const newItem = {
      material: materialId,
      name: materialDoc.name,
      supplier: supplierId,
      supplierName: supplierDoc.name,
      supplierLocation: supplierDoc.address || "Main Site",
      unit: materialDoc.unit,
      unitPrice: Number(unitPrice),
      quantity: Number(quantity),
      totalCost,
      notes,
      purchaseRequestId: req.body.purchaseRequestId || null,
      purchasedAt: new Date()
    };

    project.materials.push(newItem);

    // Update costs
    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();

    // Notify stakeholders about material addition and cost update
    const teamIds = await getProjectTeamIds(project._id, req.user._id);
    if (teamIds.length > 0) {
      await notifyUsers(
        teamIds,
        "Project Expense Alert",
        `New material added to "${project.title}": ${newItem.quantity} ${newItem.unit} of ${newItem.name}. Total project cost is now NPR ${project.totalCost?.toLocaleString()}.`,
        "financial",
        { projectId: project._id, event: "MATERIAL_ADDITION" }
      );
    }

    res.status(201).json({ success: true, data: project.materials[project.materials.length - 1] });
  } catch (err) {
    console.error("Add Material Error:", err);
    res.status(500).json({ success: false, message: "Failed to add material" });
  }
};

// PUT /api/projects/:projectId/materials/:materialId
export const updateProjectMaterial = async (req, res) => {
  try {
    const { quantity, unitPrice, notes, purchaseRequestId } = req.body;
    const query = req.user.role === "admin"
      ? { _id: req.params.projectId }
      : {
        _id: req.params.projectId,
        $or: [
          { user: req.user._id },
          { engineers: req.user._id },
          { assignedContractors: req.user._id }
        ]
      };
    const project = await Project.findOne(query);

    if (!project) return res.status(404).json({ success: false, message: "Project not found or unauthorized" });

    const itemIndex = project.materials.findIndex(m => m.material.toString() === req.params.materialId);
    if (itemIndex === -1) return res.status(404).json({ success: false, message: "Material record not found in project" });

    // Enforce requirements: only quantity should be modifiable. price and date should be fixed.
    if (quantity !== undefined) project.materials[itemIndex].quantity = Number(quantity);

    // Re-calculate total cost based on existing unit price
    project.materials[itemIndex].totalCost = project.materials[itemIndex].quantity * project.materials[itemIndex].unitPrice;

    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();

    // Notify Team
    const teamIds = await getProjectTeamIds(project._id, req.user._id);
    if (teamIds.length > 0) {
      await notifyUsers(
        teamIds,
        "Material Updated",
        `Material quantity for "${project.materials[itemIndex].name}" in "${project.title}" was updated to ${project.materials[itemIndex].quantity}.`,
        "info",
        { projectId: project._id, event: "MATERIAL_UPDATE" }
      );
    }

    res.json({ success: true, data: project.materials[itemIndex] });
  } catch (err) {
    console.error("Update Material Error:", err);
    res.status(500).json({ success: false, message: "Failed to update material" });
  }
};

// DELETE /api/projects/:projectId/materials/:materialId
export const removeMaterialFromProject = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.projectId }
      : {
        _id: req.params.projectId,
        $or: [
          { user: req.user._id },
          { engineers: req.user._id },
          { assignedContractors: req.user._id }
        ]
      };
    const project = await Project.findOne(query);
    if (!project) return res.status(404).json({ success: false, message: "Project not found or unauthorized" });

    project.materials = project.materials.filter(m => m.material.toString() !== req.params.materialId);

    project.materialCost = project.materials.reduce((sum, item) => sum + (item.totalCost || 0), 0);
    project.totalCost = (Number(project.materialCost) || 0) +
      (Number(project.laborCost) || 0) +
      (Number(project.equipmentCost) || 0) +
      (Number(project.legalFees) || 0);

    await project.save();

    // Notify Team
    const teamIds = await getProjectTeamIds(project._id, req.user._id);
    if (teamIds.length > 0) {
      await notifyUsers(
        teamIds,
        "Material Removed",
        `A material record was removed from project "${project.title}" by ${req.user.name}.`,
        "warning",
        { projectId: project._id, event: "MATERIAL_REMOVAL" }
      );
    }

    res.json({ success: false, message: "Material removed from project" });
  } catch (err) {
    console.error("Remove Material Error:", err);
    res.status(500).json({ success: false, message: "Failed to remove material" });
  }
};

// --- Stakeholder Invitations ---

// POST /api/projects/:id/invite
export const inviteStakeholder = async (req, res) => {
  try {
    const { email, role, userId } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    // Verify user has permission (only project creator or admin)
    if (req.user.role !== "admin" && project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized to invite stakeholders" });
    }

    // NEW: userId-based flow (Client/PM selected from dropdown — no email needed)
    if (userId) {
      await autoInviteStakeholder(project._id, role, userId);
      await logActivity(req.user._id, "Stakeholder Invited", `Auto-invited user as ${role} for "${project.title}"`);
      return res.json({ success: true, message: `Invitation sent to selected ${role}` });
    }

    const invitationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Create invitation record and get token
    const invitation = await ProjectInvitation.findOneAndUpdate(
      { projectId: project._id, email: email ? email.toLowerCase() : null, role },
      { invitationCode, status: "Pending" },
      { upsert: true, new: true }
    );

    // Build join link using configured FRONTEND_URL when available
    const FRONTEND_URL = (process.env.FRONTEND_URL || "").replace(/\/+$/, "");
    const frontendBase = FRONTEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
    if (!FRONTEND_URL && process.env.NODE_ENV === "production") {
      console.error("FRONTEND_URL is not configured in production. Invitation links may be invalid.");
    }

    const joinLink = frontendBase
      ? `${frontendBase}/join-project?token=${invitation.invitationToken}`
      : `/join-project?token=${invitation.invitationToken}`;

    // Send Email ONLY if email is provided
    if (email) {
      await sendEmail(email, "projectInvitation", {
        projectTitle: project.title,
        role,
        inviteCode: invitation.invitationCode,
        joinLink,
      });
    }

    await logActivity(req.user._id, "Stakeholder Invited", `Generated invitation as ${role} for "${project.title}" ${email ? `(Sent to ${email})` : '(Link Generated)'}`);

    res.json({
      success: true,
      message: email ? `Invitation sent to ${email}` : `Invitation link generated for ${role}`,
      invitation: {
        code: invitation.invitationCode,
        token: invitation.invitationToken,
        role: invitation.role,
        link: joinLink,
      }
    });
  } catch (err) {
    console.error("Invite Stakeholder Error:", err);
    res.status(500).json({ success: false, message: "Failed to send invitation" });
  }
};

// POST /api/projects/join
export const acceptProjectInvitation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { inviteCode } = req.body;
    const invitation = await ProjectInvitation.findOne({
      invitationCode: inviteCode.trim(),
      status: "Pending",
    }).populate("projectId");

    if (!invitation) {
      return res.status(400).json({ success: false, message: "Invalid or expired invitation code" });
    }

    const project = await Project.findById(invitation.projectId._id);
    if (!project) return res.status(404).json({ success: false, message: "Project no longer exists" });
    // Ensure owner field exists for legacy projects
    if (!project.owner) {
      project.owner = project.user;
    }

    // Ensure stakeholder arrays exist (once)
    if (!Array.isArray(project.clients)) project.clients = [];
    if (!Array.isArray(project.engineers)) project.engineers = [];
    if (!Array.isArray(project.assignedContractors)) project.assignedContractors = [];
    // Define userId for later checks


    // Check if user is already a stakeholder
    const alreadyMember =
      (invitation.role === "client" && project.clients.some(id => id.toString() === userId.toString())) ||
      (invitation.role === "engineer" && project.engineers.some(id => id.toString() === userId.toString())) ||
      (invitation.role === "contractor" && project.assignedContractors.some(id => id.toString() === userId.toString()));

    if (alreadyMember) {
      // Log duplicate acceptance attempt
      await logActivity(userId, "Joined Project (duplicate)", `User already a ${invitation.role} in project "${project.title}"`);
      return res.json({
        success: true,
        message: `You are already a ${invitation.role} of this project.`,
        project,
      });
    }

    // Add stakeholder if not present
    if (invitation.role === "client") {
      project.clients.push(userId);
    } else if (invitation.role === "engineer") {
      project.engineers.push(userId);
    } else if (invitation.role === "contractor") {
      project.assignedContractors.push(userId);
    }

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId },
      { roleInProject: invitation.role, status: "Accepted" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await project.save();

    // Mark invitation as accepted
    invitation.status = "Accepted";
    await invitation.save();

    // Notify Team
    const recipients = await getProjectTeamIds(project._id, req.user._id);
    await notifyUsers(
      recipients,
      "New Stakeholder Joined",
      `${req.user.name} has joined "${project.title}" as ${invitation.role}.`,
      "info",
      { projectId: project._id }
    );

    await logActivity(userId, "Joined Project", `Joined "${project.title}" as ${invitation.role}`);

    res.json({
      success: true,
      message: `Successfully joined ${project.title} as ${invitation.role}`,
      project
    });
  } catch (err) {
    console.error("Accept Invitation Error:", err);
    res.status(500).json({ success: false, message: "Failed to join project" });
  }
};

// GET /api/projects/invitations/me
export const getUserInvitations = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const invitations = await ProjectInvitation.find({
      email: user.email.toLowerCase(),
    }).populate({
      path: "projectId",
      select: "title description location budget user",
      populate: { path: "user", select: "name email profilePicture" }
    });

    res.json({ success: true, data: invitations });
  } catch (err) {
    console.error("Get User Invitations Error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch invitations" });
  }
};

// POST /api/projects/invitations/:id/respond
export const respondToInvitation = async (req, res) => {
  try {
    const { status } = req.body; // "Accepted" or "Rejected"
    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    // Find by _id first, then verify ownership separately for better error messages
    const invitation = await ProjectInvitation.findById(req.params.id);

    if (!invitation) {
      return res.status(404).json({ success: false, message: "Invitation not found" });
    }

    // Security: verify this invitation belongs to the current user
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      return res.status(403).json({ success: false, message: "This invitation does not belong to you" });
    }

    // Check it's still actionable
    if (invitation.status !== "Pending") {
      return res.status(400).json({ message: `Invitation already ${invitation.status.toLowerCase()}` });
    }

    if (status === "Accepted") {
      const project = await Project.findById(invitation.projectId);
      if (!project) return res.status(404).json({ success: false, message: "Project not found" });
      
      // Ensure owner field exists for legacy projects
      if (!project.owner) {
        // Prefer existing user field, otherwise fallback to the accepting user's ID
        if (project.user) {
          project.owner = project.user;
        } else {
          project.owner = req.user._id;
        }
      }

      const userId = req.user._id;

      if (invitation.role === "client") {
        if (!Array.isArray(project.clients)) project.clients = [];
        if (!project.clients?.some(id => id.toString() === userId.toString())) {
          project.clients.push(userId);
        }
      } else if (invitation.role === "engineer") {
        if (!Array.isArray(project.engineers)) project.engineers = [];
        if (!project.engineers?.some(id => id.toString() === userId.toString())) {
          project.engineers.push(userId);
        }
      } else if (invitation.role === "contractor") {
        if (!Array.isArray(project.assignedContractors)) project.assignedContractors = [];
        if (!project.assignedContractors?.some(id => id.toString() === userId.toString())) {
          project.assignedContractors.push(userId);
        }
      }

      await ProjectMember.findOneAndUpdate(
        { projectId: project._id, userId },
        { roleInProject: invitation.role, status: "Accepted" },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      await project.save();

      // Notify Team
      const recipients = await getProjectTeamIds(project._id, req.user._id);
      await notifyUsers(
        recipients,
        "New Stakeholder Joined",
        `${req.user.name} has joined "${project.title}" as ${invitation.role}.`,
        "info",
        { projectId: project._id, senderId: req.user._id }
      );

      await logActivity(userId, "Joined Project", `Joined "${project.title}" as ${invitation.role}`);
    } else if (status === "Rejected") {
      const project = await Project.findById(invitation.projectId);
      if (project) {
        const userId = req.user._id;

        // Remove from arrays
        if (invitation.role === "client") {
          project.clients = project.clients.filter(id => id.toString() !== userId.toString());
        } else if (invitation.role === "engineer") {
          project.engineers = project.engineers.filter(id => id.toString() !== userId.toString());
        } else if (invitation.role === "contractor") {
          project.assignedContractors = project.assignedContractors.filter(id => id.toString() !== userId.toString());
        }

        await project.save();

        await notifyUsers(
          [project.user],
          "Invitation Declined",
          `${req.user.name} has declined your invitation to join "${project.title}" as ${invitation.role}.`,
          "error",
          { projectId: project._id, senderId: req.user._id }
        );
      }
    }

    invitation.status = status;
    await invitation.save();

    res.json({ success: true, message: `Invitation ${status.toLowerCase()}` });
  } catch (err) {
    console.error("Respond Invitation Error:", err);
    res.status(500).json({ success: false, message: "Failed to respond to invitation" });
  }
};

// uploadBlueprint - Add technical blueprints (Engr only)
export const uploadBlueprint = async (req, res) => {
  try {
    const { title, description, file, version } = req.body;
    if (!file || !title) return res.status(400).json({ success: false, message: "Blueprint file and title are required" });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isContractor = project.assignedContractors?.some(id => id.toString() === req.user._id.toString());
    const isOwner = project.user.toString() === req.user._id.toString();

    if (!isEngineer && !isContractor && !isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not authorized to upload blueprints" });
    }

    const newBlueprint = {
      title,
      description,
      file,
      version: version || "1.0",
      uploadedBy: req.user._id,
      createdAt: new Date()
    };

    project.blueprints.push(newBlueprint);
    await project.save();

    // Notify all stakeholders about new blueprint
    const recipients = await getProjectTeamIds(project._id, req.user._id);

    await notifyUsers(
      recipients,
      "Technical Blueprint Published",
      `Plan "${title}" (v${newBlueprint.version}) has been added to project "${project.title}" by ${req.user.name}.`,
      "info",
      { projectId: project._id }
    );

    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    console.error("Blueprint Error:", err);
    res.status(500).json({ success: false, message: "Server error uploading blueprint" });
  }
};

// PUT update blueprint
export const updateBlueprint = async (req, res) => {
  try {
    const { title, description, version } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isContractor = project.assignedContractors?.some(id => id.toString() === req.user._id.toString());
    const isOwner = project.user.toString() === req.user._id.toString();

    if (!isEngineer && !isContractor && !isOwner && !isAdmin) return res.status(403).json({ success: false, message: "Not authorized" });

    const blueprint = project.blueprints.id ? project.blueprints.id(req.params.blueprintId) : project.blueprints.find(b => b._id.toString() === req.params.blueprintId);
    if (!blueprint) return res.status(404).json({ success: false, message: "Blueprint not found" });

    if (title) blueprint.title = title;
    if (description) blueprint.description = description;
    if (version) blueprint.version = version;

    await project.save();
    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error updating blueprint" });
  }
};

// DELETE blueprint
export const deleteBlueprint = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isContractor = project.assignedContractors?.some(id => id.toString() === req.user._id.toString());
    const isOwner = project.user.toString() === req.user._id.toString();

    if (!isEngineer && !isContractor && !isOwner && !isAdmin) return res.status(403).json({ success: false, message: "Not authorized" });

    project.blueprints = project.blueprints.filter(bp => bp._id.toString() !== req.params.blueprintId);
    await project.save();
    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error deleting blueprint" });
  }
};

// Check invitation by token (public)
export const checkInvitation = async (req, res) => {
  try {
    const invitation = await ProjectInvitation.findOne({
      invitationToken: req.params.token,
      status: "Pending"
    }).populate("projectId", "title description");

    if (!invitation) return res.status(404).json({ success: false, message: "Invitation not found or consumed" });
    res.json({ success: true, data: invitation });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error checking invitation" });
  }
};

// Join project by token (authenticated)
export const joinProjectByToken = async (req, res) => {
  try {
    const { inviteToken } = req.body;
    const invitation = await ProjectInvitation.findOne({
      invitationToken: inviteToken,
      status: "Pending"
    });

    if (!invitation) return res.status(400).json({ success: false, message: "Invalid or consumed invitation" });

    const project = await Project.findById(invitation.projectId);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    // Ensure owner exists for legacy projects
    if (!project.owner) {
      project.owner = project.user;
    }

    // Ensure stakeholder arrays exist
    if (!Array.isArray(project.clients)) project.clients = [];
    if (!Array.isArray(project.engineers)) project.engineers = [];
    if (!Array.isArray(project.assignedContractors)) project.assignedContractors = [];

    // Role assignment
    const role = invitation.role;
    if (role === "client") {
      if (!project.clients.includes(req.user._id)) project.clients.push(req.user._id);
    } else if (role === "engineer" && !project.engineers.includes(req.user._id)) {
      project.engineers.push(req.user._id);
    } else if (role === "contractor" && !project.assignedContractors.includes(req.user._id)) {
      project.assignedContractors.push(req.user._id);
    }

    invitation.status = "Accepted";
    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: req.user._id },
      { roleInProject: role, status: "Accepted" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await invitation.save();
    await project.save();

    const recipients = await getProjectTeamIds(project._id, req.user._id);
    await notifyUsers(
      recipients,
      "New Stakeholder Joined",
      `${req.user.name} has joined "${project.title}" as ${invitation.role} via link.`,
      "success",
      { projectId: project._id }
    );

    res.json({ success: true, message: "Joined successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error joining project" });
  }
};

// ============================================================
// HARDENED INVITATION & RBAC COLLABORATION CONTROLLERS (NEW)
// ============================================================

// POST /api/projects/:id/invite - Hardened collaborator invite flow
export const inviteCollaboratorNew = async (req, res) => {
  try {
    const { email, role, userId } = req.body;
    
    // 1. Basic validation
    if (!role || !["engineer", "contractor", "client", "supplier"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role specified." });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    // 2. Security Check (Only owner/admin can invite)
    if (!canManageCollaborators(project, req.user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Only the project owner or system admin can invite collaborators." });
    }

    // 3. Resolve target user (must exist in system)
    let targetUser = null;
    if (userId) {
      targetUser = await User.findById(userId);
    } else if (email) {
      targetUser = await User.findOne({ email: email.toLowerCase() });
    }

    if (!targetUser) {
      return res.status(404).json({ success: false, message: "User not found. Collaborators must register an account first." });
    }

    // 4. Safe Guard Checks
    const targetUserIdStr = targetUser._id.toString();

    // Prevent self-invitation
    if (targetUserIdStr === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You cannot invite yourself to the project." });
    }

    // Prevent owner invitation
    if (isProjectOwner(project, targetUser)) {
      return res.status(400).json({ success: false, message: "The project owner is already a permanent member." });
    }

    // Prevent inviting active collaborators
    if (isProjectCollaborator(project, targetUser)) {
      return res.status(400).json({ success: false, message: "This user is already an active collaborator on this project." });
    }

    // Prevent duplicate pending invitations
    const hasPending = project.pendingInvitations.some(
      (inv) => inv && inv.user && inv.user.toString() === targetUserIdStr && inv.status === "Pending"
    );
    if (hasPending) {
      return res.status(400).json({ success: false, message: "An invitation is already pending for this user." });
    }

    // 5. Concurrency Race Condition Protection - Atomic update
    const updatedProject = await Project.findOneAndUpdate(
      {
        _id: project._id,
        "pendingInvitations.user": { $ne: targetUser._id },
        "collaborators.user": { $ne: targetUser._id },
        owner: { $ne: targetUser._id }
      },
      {
        $push: {
          pendingInvitations: {
            user: targetUser._id,
            role: role,
            invitedBy: req.user._id,
            status: "Pending",
            createdAt: new Date()
          }
        }
      },
      { new: true }
    );

    if (!updatedProject) {
      return res.status(400).json({ success: false, message: "Failed to create invitation: User is already invited, a collaborator, or the owner." });
    }

    // 6. Legacy Synchronization (Synchronize ProjectInvitation & ProjectMember)
    const invitationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const invitationToken = Math.random().toString(36).substring(2) + Date.now().toString(36);

    const invitation = await ProjectInvitation.findOneAndUpdate(
      { projectId: project._id, email: targetUser.email.toLowerCase(), role },
      { invitationCode, invitationToken, status: "Pending", expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: targetUser._id },
      { roleInProject: role, status: "Pending" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // 7. Notification suppressed until invitation is accepted
    try {
      const FRONTEND_URL = (process.env.FRONTEND_URL || "").replace(/\/+$/, "");
      const frontendBase = FRONTEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
      const joinLink = `${frontendBase}/join-project?token=${invitation.invitationToken}`;

      await sendEmail(targetUser.email, "projectInvitation", {
        projectTitle: project.title,
        role,
        inviteCode: invitation.invitationCode,
        joinLink,
      });
    } catch (emailErr) {
      console.error("Non-blocking notification error (email):", emailErr.message);
    }

    // 8. Audit Logging
    await logActivity(req.user._id, "Invitation Sent", `Invited ${targetUser.email} as ${role} for project "${project.title}"`, {
      projectId: project._id,
      targetUserId: targetUser._id,
      ipAddress: req.ip,
      metadata: { role, email: targetUser.email },
    });

    const insertedInvite = updatedProject.pendingInvitations.find(
      (inv) => inv && inv.user && inv.user.toString() === targetUserIdStr
    );

    return res.status(201).json({
      success: true,
      message: `Invitation successfully sent to ${targetUser.name}`,
      invitation: {
        _id: insertedInvite ? insertedInvite._id : null,
        user: targetUser._id,
        email: targetUser.email,
        role,
        status: "Pending"
      }
    });
  } catch (err) {
    console.error("Invite Collaborator Error:", err);
    return res.status(500).json({ success: false, message: "Failed to send invitation." });
  }
};

// POST /api/projects/:id/invitations/:inviteId/accept - Hardened invitation accept flow
export const acceptInvitationNew = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    // 1. Locate invitation inside project document
    const inviteItem = project.pendingInvitations.id(req.params.inviteId);
    if (!inviteItem) {
      return res.status(404).json({ success: false, message: "Invitation not found." });
    }

    // 2. Perform validations
    if (inviteItem.status !== "Pending") {
      return res.status(400).json({ success: false, message: `This invitation has already been ${inviteItem.status.toLowerCase()}.` });
    }

    if (inviteItem.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: This invitation does not belong to you." });
    }

    if (isProjectCollaborator(project, req.user._id)) {
      return res.status(400).json({ success: false, message: "You are already an active collaborator on this project." });
    }

    if (isProjectOwner(project, req.user._id)) {
      return res.status(400).json({ success: false, message: "The project owner cannot accept invitations." });
    }

    // 3. Concurrency Protection & State Transition - Atomic update
    const updatedProject = await Project.findOneAndUpdate(
      {
        _id: project._id,
        "pendingInvitations._id": req.params.inviteId,
        "pendingInvitations.status": "Pending",
        "collaborators.user": { $ne: req.user._id }
      },
      {
        $set: {
          "pendingInvitations.$.status": "Accepted"
        },
        $push: {
          collaborators: {
            user: req.user._id,
            role: inviteItem.role,
            joinedAt: new Date(),
            invitedBy: inviteItem.invitedBy
          }
        }
      },
      { new: true }
    );

    // Ensure owner exists for legacy projects
    if (!updatedProject.owner) {
      updatedProject.owner = updatedProject.user;
    }

    if (!updatedProject) {
      return res.status(400).json({ success: false, message: "Failed to accept invitation: Parallel modification detected." });
    }

    // Ensure legacy arrays exist
    if (!Array.isArray(updatedProject.clients)) updatedProject.clients = [];
    if (!Array.isArray(updatedProject.engineers)) updatedProject.engineers = [];
    if (!Array.isArray(updatedProject.assignedContractors)) updatedProject.assignedContractors = [];

    // 4. Legacy System Synchronization
    const role = inviteItem.role;
    if (role === "client") {
      if (!updatedProject.clients.includes(req.user._id)) {
        updatedProject.clients.push(req.user._id);
      }
    } else if (role === "engineer") {
      if (!updatedProject.engineers.includes(req.user._id)) {
        updatedProject.engineers.push(req.user._id);
      }
    } else if (role === "contractor") {
      if (!updatedProject.assignedContractors.includes(req.user._id)) {
        updatedProject.assignedContractors.push(req.user._id);
      }
    }

    // Clean up duplicate pending invites if any for safety
    updatedProject.pendingInvitations = updatedProject.pendingInvitations.filter(
      (inv) => !(inv && inv.user && inv.user.toString() === req.user._id.toString() && inv._id.toString() !== req.params.inviteId)
    );

    await updatedProject.save();

    // Sync legacy standalone models
    await ProjectInvitation.findOneAndUpdate(
      { projectId: project._id, email: req.user.email.toLowerCase(), role },
      { status: "Accepted" }
    );

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: req.user._id },
      { status: "Accepted", roleInProject: role }
    );

    // 5. Safe Notification Dispatch
    try {
      await notifyUsers(
        [updatedProject.owner || updatedProject.user],
        "New Stakeholder Joined",
        `${req.user.name} joined the project`,
        "success",
        { projectId: project._id, senderId: req.user._id }
      );
    } catch (notifErr) {
      console.error("Non-blocking accept notification error:", notifErr.message);
    }

    // 6. Audit Logging
    await logActivity(req.user._id, "Invitation Accepted", `${req.user.name} accepted invitation as ${role} for project "${project.title}"`, {
      projectId: project._id,
      ipAddress: req.ip,
      metadata: { role, invitationId: req.params.inviteId },
    });

    return res.json({
      success: true,
      message: `Successfully joined ${project.title} as ${role}`,
      project: updatedProject
    });
  } catch (err) {
    console.error("Accept Invitation Error:", err);
    return res.status(500).json({ success: false, message: "Server error accepting invitation." });
  }
};

// POST /api/projects/:id/invitations/:inviteId/reject - Hardened invitation reject flow
export const rejectInvitationNew = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    // 1. Locate invitation inside project document
    const inviteItem = project.pendingInvitations.id(req.params.inviteId);
    if (!inviteItem) {
      return res.status(404).json({ success: false, message: "Invitation not found." });
    }

    // 2. Perform validations
    if (inviteItem.status !== "Pending") {
      return res.status(400).json({ success: false, message: `This invitation has already been ${inviteItem.status.toLowerCase()}.` });
    }

    if (inviteItem.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized: This invitation does not belong to you." });
    }

    // 3. Concurrency Protection & State Transition - Atomic update
    const updatedProject = await Project.findOneAndUpdate(
      {
        _id: project._id,
        "pendingInvitations._id": req.params.inviteId,
        "pendingInvitations.status": "Pending"
      },
      {
        $set: {
          "pendingInvitations.$.status": "Rejected"
        }
      },
      { new: true }
    );

    if (!updatedProject) {
      return res.status(400).json({ success: false, message: "Failed to reject invitation: Parallel modification detected." });
    }

    // 4. Sync legacy models
    await ProjectInvitation.findOneAndUpdate(
      { projectId: project._id, email: req.user.email.toLowerCase(), role: inviteItem.role },
      { status: "Rejected" }
    );

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: req.user._id },
      { status: "Rejected" }
    );

    // 5. Safe Notification Dispatch
    try {
      await notifyUsers(
        [updatedProject.owner || updatedProject.user],
        "Invitation Declined",
        `${req.user.name} declined the invitation`,
        "warning",
        { projectId: project._id, senderId: req.user._id }
      );
    } catch (notifErr) {
      console.error("Non-blocking reject notification error:", notifErr.message);
    }

    // 6. Audit Logging
    await logActivity(req.user._id, "Invitation Rejected", `${req.user.name} rejected invitation as ${inviteItem.role} for project "${project.title}"`, {
      projectId: project._id,
      ipAddress: req.ip,
      metadata: { role: inviteItem.role, invitationId: req.params.inviteId },
    });

    return res.json({
      success: true,
      message: "Invitation successfully rejected."
    });
  } catch (err) {
    console.error("Reject Invitation Error:", err);
    return res.status(500).json({ success: false, message: "Server error rejecting invitation." });
  }
};

// DELETE collaborator — Uses "removed" status, revokes access, creates audit trail
export const removeCollaborator = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });

    const targetUserId = req.params.userId;
    const currentUserId = req.user._id || req.user.userId;

    // Permission check: owner/admin can remove anyone; contractor can remove contractors/engineers/clients
    const isOwnerOrAdmin = canManageCollaborators(project, req.user);
    const isContractor = req.projectRole === "contractor" || req.user.role === "contractor";

    if (!isOwnerOrAdmin && !isContractor) {
      return res.status(403).json({ success: false, message: "Forbidden: You do not have permission to remove collaborators." });
    }

    // Prevent owner removal
    const ownerId = (project.owner || project.user)?.toString();
    if (ownerId === targetUserId) {
      return res.status(400).json({ success: false, message: "Cannot remove the project owner" });
    }

    // Prevent self-removal
    if (currentUserId.toString() === targetUserId) {
      return res.status(400).json({ success: false, message: "Cannot remove yourself from the project." });
    }

    // Contractor can only remove contractors, engineers, clients — not other owners/admins
    if (isContractor && !isOwnerOrAdmin) {
      const targetMember = await ProjectMember.findOne({
        projectId: project._id,
        userId: targetUserId,
        status: "Accepted",
      }).select("roleInProject").lean();

      const CONTRACTOR_REMOVABLE = new Set(["contractor", "engineer", "client"]);
      if (!targetMember || !CONTRACTOR_REMOVABLE.has(targetMember.roleInProject)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden: Contractors can only remove contractors, engineers, or clients.",
        });
      }
    }

    // Capture original lengths for removal verification
    const originalCollaboratorsLength = project.collaborators ? project.collaborators.length : 0;
    const originalClientsLength = project.clients ? project.clients.length : 0;
    const originalEngineersLength = project.engineers ? project.engineers.length : 0;
    const originalContractorsLength = project.assignedContractors ? project.assignedContractors.length : 0;
    const originalPendingLength = project.pendingInvitations ? project.pendingInvitations.length : 0;

    // Remove from collaborators array
    project.collaborators = project.collaborators.filter(c => c.user.toString() !== targetUserId);

    // Remove from legacy arrays
    if (Array.isArray(project.clients)) {
      project.clients = project.clients.filter(id => id.toString() !== targetUserId);
    }
    if (Array.isArray(project.engineers)) {
      project.engineers = project.engineers.filter(id => id.toString() !== targetUserId);
    }
    if (Array.isArray(project.assignedContractors)) {
      project.assignedContractors = project.assignedContractors.filter(id => id.toString() !== targetUserId);
    }

    // Remove any pending invitations for this user
    if (Array.isArray(project.pendingInvitations)) {
      project.pendingInvitations = project.pendingInvitations.filter(inv => inv.user.toString() !== targetUserId);
    }

    // Verify that something was actually removed
    const wasRemoved = (
      originalCollaboratorsLength !== project.collaborators.length ||
      originalClientsLength !== (project.clients ? project.clients.length : 0) ||
      originalEngineersLength !== (project.engineers ? project.engineers.length : 0) ||
      originalContractorsLength !== (project.assignedContractors ? project.assignedContractors.length : 0) ||
      originalPendingLength !== (project.pendingInvitations ? project.pendingInvitations.length : 0)
    );

    if (!wasRemoved) {
      return res.status(404).json({ success: false, message: "User not found in project collaborators or invitations" });
    }

    await project.save();

    // Update ProjectMember to "removed" status (instead of deleting) for audit trail
    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: targetUserId },
      {
        status: "removed",
        removedBy: currentUserId,
        removedAt: new Date(),
      },
      { upsert: true }
    );

    // Cleanup legacy invitation records
    const targetUser = await User.findById(targetUserId);
    if (targetUser) {
      await ProjectInvitation.deleteMany({ projectId: project._id, email: targetUser.email.toLowerCase() });
    }

    // Notify the removed user (non‑blocking) — with proper message format
    if (targetUser) {
      try {
        await notifyUsers(
          [targetUser._id],
          "You were removed from project",
          `${req.user.name} has removed you from project "${project.title}".`,
          "error",
          {
            projectId: project._id,
            senderId: currentUserId,
            metadata: { removedBy: req.user.name, removedAt: new Date().toISOString() },
          }
        );
      } catch (notifErr) {
        console.warn("Removal notification error:", notifErr.message);
      }
    }

    // Audit logging
    await logActivity(currentUserId, "Member Removed", `${req.user.name} removed user from project "${project.title}"`, {
      targetUserId,
      projectId: project._id,
      ipAddress: req.ip,
      metadata: {
        removedUser: targetUser?.email || targetUserId,
        removedBy: req.user.name,
        removedAt: new Date().toISOString(),
      },
    });

    return res.json({ success: true, message: "Collaborator removed successfully. Access has been revoked." });
  } catch (err) {
    console.error("Remove Collaborator Error:", err);
    return res.status(500).json({ success: false, message: "Failed to remove collaborator" });
  }
};

// GET /api/projects/:id/collaborators - Fetch all collaborators + pending invitations
export const getCollaborators = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate("collaborators.user", "name email role")
      .populate("owner", "name email")
      .select("collaborators owner pendingInvitations")
      .lean();

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const collaborators = (project.collaborators || []).map((c) => ({
      _id: c.user?._id,
      name: c.user?.name,
      email: c.user?.email,
      role: c.role,
      joinedAt: c.joinedAt,
    }));

    let pendingInvitations = [];
    try {
      const invites = await ProjectInvitation.find({ projectId: req.params.id, status: "Pending" })
        .populate("userId", "name email")
        .lean();
      pendingInvitations = invites.map((inv) => ({
        _id: inv._id,
        user: inv.userId,
        role: inv.roleInProject || inv.role,
        status: inv.status,
      }));
    } catch { /* no invitations model or query fails */ }

    return res.json({ success: true, collaborators, pendingInvitations });
  } catch (err) {
    console.error("Get Collaborators Error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch collaborators" });
  }
};
