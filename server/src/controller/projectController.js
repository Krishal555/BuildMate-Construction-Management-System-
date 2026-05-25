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

// GET /api/projects - Get projects belonging to user (or all if admin)
export const getProjects = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    let query;

    if (role === "admin") {
      // Admin sees everything
      query = {};
    } else {
      // For all stakeholders, only show projects where this user is a member or direct assignee
      const accepted = await ProjectInvitation.find({
        email: req.user.email,
        status: "Accepted",
      }).select("projectId").lean();
      const acceptedIds = accepted.map((inv) => inv.projectId);
      const membershipQuery = await buildProjectMembershipQuery(req.user);

      query = {
        $or: [
          ...(membershipQuery.$or || []),
          { _id: { $in: acceptedIds } },                 // legacy accepted invite
        ],
      };
    }

    const projects = await Project.find(query)
      .sort({ createdAt: -1 })
      .populate("clients", "name role profilePicture")
      .populate("projectManager", "name role profilePicture")
      .populate("engineers", "name role profilePicture")
      .populate("assignedContractors", "name email role profilePicture")
      .populate("user", "name role profilePicture");

    res.json({ success: true, count: projects.length, data: projects });
  } catch (err) {
    console.error("Error fetching projects:", err);
    res.status(500).json({ message: "Failed to fetch projects" });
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
      .populate("projectManager", "name email phone company role profilePicture")
      .populate("engineers", "name email phone company role profilePicture")
      .populate("assignedContractors", "name email role phone company profilePicture")
      .populate("user", "name email role profilePicture");

    if (!project) return res.status(404).json({ message: "Project not found" });

    // Fetch invitations to show confirmation status
    const invitations = await ProjectInvitation.find({ projectId }).select("email role status").lean();

    const projectObj = project.toObject();

    res.json({ success: true, data: { ...projectObj, invitations } });
  } catch (err) {
    console.error("Error fetching project:", err);
    res.status(500).json({ message: "Failed to fetch project" });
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
    const { clients, projectManager, engineers, assignedContractors, ...createData } = req.body;

    if (createData.startDate === "") createData.startDate = null;
    if (createData.endDate === "") createData.endDate = null;
    if (createData.budget === "") createData.budget = 0;

    const clientIds = Array.isArray(clients) ? clients.filter(Boolean) : (clients ? [clients] : []);

    const project = await Project.create({
      ...createData,
      user: req.user._id,
      ...(clientIds.length > 0 && { clients: clientIds }),
      ...(projectManager && projectManager !== "" && { projectManager }),
      ...(Array.isArray(engineers) && engineers.length > 0 && { engineers }),
      ...(Array.isArray(assignedContractors) && assignedContractors.length > 0 && { assignedContractors }),
    });

    await ProjectMember.findOneAndUpdate(
      { projectId: project._id, userId: req.user._id },
      { roleInProject: req.user.role === "admin" ? "admin" : "project_manager", status: "Accepted" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const creatorId = req.user._id.toString();

    if (projectManager && projectManager !== "" && projectManager.toString() !== creatorId) {
      await autoInviteStakeholder(project._id, "project_manager", projectManager);
    } else if (projectManager && projectManager.toString() === creatorId) {
      await notifyUsers(
        [req.user._id],
        "You Are the Project Manager",
        `You created and are managing "${project.title}". Your role has been set automatically.`,
        "info"
      );
    }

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

    await logActivity(req.user._id, "Project Created", `Project "${project.title}" was created.`);

    const populated = await Project.findById(project._id)
      .populate("user", "name")
      .populate("clients", "name")
      .populate("projectManager", "name")
      .populate("engineers", "name")
      .populate("assignedContractors", "name email role");

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    console.error("Error creating project:", err);
    res.status(500).json({ message: "Failed to create project" });
  }
};

// UPDATE project
export const updateProject = async (req, res) => {
  try {
    const { clients, projectManager, engineers, assignedContractors, ...updateData } = req.body;

    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

    const clientIds = Array.isArray(clients) ? clients.filter(Boolean) : (clients ? [clients] : undefined);

    const stakeholderUpdates = {};
    if (clientIds !== undefined) stakeholderUpdates.clients = clientIds;
    if (projectManager !== undefined) stakeholderUpdates.projectManager = projectManager || null;
    if (Array.isArray(engineers)) stakeholderUpdates.engineers = engineers;
    if (assignedContractors !== undefined) stakeholderUpdates.assignedContractors = assignedContractors || [];

    const project = await Project.findOneAndUpdate(
      query,
      { $set: { ...updateData, ...stakeholderUpdates } },
      { new: true, runValidators: true }
    ).populate("user", "name")
      .populate("clients", "name")
      .populate("projectManager", "name")
      .populate("engineers", "name")
      .populate("assignedContractors", "name email role");

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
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
    if (projectManager && projectManager !== "" && projectManager.toString() !== creatorId) {
      await autoInviteStakeholder(project._id, "project_manager", projectManager).catch(() => { });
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
    res.status(500).json({ message: "Failed to update project" });
  }
};

// DELETE project
export const deleteProject = async (req, res) => {
  try {
    // Only the project owner (creator) can delete the project
    const query = { _id: req.params.id, user: req.user._id };

    const project = await Project.findOneAndDelete(query);

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }

    // Notify stakeholders about project deletion
    const recipients = [
      ...(project.clients || []),
      project.projectManager,
      ...(project.engineers || [])
    ].filter(id => id && id.toString() !== req.user._id.toString());

    await notifyUsers(
      recipients,
      "Project Deleted",
      `Project "${project.title}" has been deleted by the owner.`,
      "error"
    );

    await logActivity(req.user._id, "Project Deleted", `Project "${project.title}" was deleted.`);

    res.json({ message: "Project deleted successfully" });
  } catch (err) {
    console.error("Error deleting project:", err);
    res.status(500).json({ message: "Failed to delete project" });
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
        { projectManager: req.user._id },
        { engineers: req.user._id },
        { "materials.supplier": req.user._id }
      ]
    };

    const project = await Project.findOne(query)
      .populate("materials.material", "name unit code")
      .populate("materials.supplier", "name email company");

    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json({ success: true, data: project.materials });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch project materials" });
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
          { projectManager: req.user._id }
        ]
      };

    const [project, materialDoc, supplierDoc] = await Promise.all([
      Project.findOne(query),
      Material.findById(materialId),
      User.findById(supplierId)
    ]);

    if (!project) return res.status(404).json({ message: "Project not found" });
    if (!materialDoc) return res.status(404).json({ message: "Material not found" });
    if (!supplierDoc) return res.status(404).json({ message: "Supplier not found" });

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
    res.status(500).json({ message: "Failed to add material" });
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
          { projectManager: req.user._id }
        ]
      };
    const project = await Project.findOne(query);

    if (!project) return res.status(404).json({ message: "Project not found or unauthorized" });

    const itemIndex = project.materials.findIndex(m => m.material.toString() === req.params.materialId);
    if (itemIndex === -1) return res.status(404).json({ message: "Material record not found in project" });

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
    res.status(500).json({ message: "Failed to update material" });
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
          { projectManager: req.user._id }
        ]
      };
    const project = await Project.findOne(query);
    if (!project) return res.status(404).json({ message: "Project not found or unauthorized" });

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

    res.json({ message: "Material removed from project" });
  } catch (err) {
    console.error("Remove Material Error:", err);
    res.status(500).json({ message: "Failed to remove material" });
  }
};

// --- Stakeholder Invitations ---

// POST /api/projects/:id/invite
export const inviteStakeholder = async (req, res) => {
  try {
    const { email, role, userId } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) return res.status(404).json({ message: "Project not found" });

    // Verify user has permission (only project creator or admin)
    if (req.user.role !== "admin" && project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized to invite stakeholders" });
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
    res.status(500).json({ message: "Failed to send invitation" });
  }
};

// POST /api/projects/join
export const acceptProjectInvitation = async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const invitation = await ProjectInvitation.findOne({
      invitationCode: inviteCode.trim(),
      status: "Pending",
    }).populate("projectId");

    if (!invitation) {
      return res.status(400).json({ message: "Invalid or expired invitation code" });
    }

    const project = await Project.findById(invitation.projectId._id);
    if (!project) return res.status(404).json({ message: "Project no longer exists" });

    // Link user to project based on role
    const userId = req.user._id;

    if (invitation.role === "client") {
      if (!project.clients.some(id => id.toString() === userId.toString())) {
        project.clients.push(userId);
      }
    } else if (invitation.role === "project_manager") {
      project.projectManager = userId;
    } else if (invitation.role === "engineer") {
      // Avoid duplicates using string comparison
      if (!project.engineers.some(id => id.toString() === userId.toString())) {
        project.engineers.push(userId);
      }
    } else if (invitation.role === "contractor") {
      if (!project.assignedContractors.some(id => id.toString() === userId.toString())) {
        project.assignedContractors.push(userId);
      }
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
    res.status(500).json({ message: "Failed to join project" });
  }
};

// GET /api/projects/invitations/me
export const getUserInvitations = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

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
    res.status(500).json({ message: "Failed to fetch invitations" });
  }
};

// POST /api/projects/invitations/:id/respond
export const respondToInvitation = async (req, res) => {
  try {
    const { status } = req.body; // "Accepted" or "Rejected"
    if (!["Accepted", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Find by _id first, then verify ownership separately for better error messages
    const invitation = await ProjectInvitation.findById(req.params.id);

    if (!invitation) {
      return res.status(404).json({ message: "Invitation not found" });
    }

    // Security: verify this invitation belongs to the current user
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      return res.status(403).json({ message: "This invitation does not belong to you" });
    }

    // Check it's still actionable
    if (invitation.status !== "Pending") {
      return res.status(400).json({ message: `Invitation already ${invitation.status.toLowerCase()}` });
    }

    if (status === "Accepted") {
      const project = await Project.findById(invitation.projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });

      const userId = req.user._id;

      if (invitation.role === "client") {
        if (!project.clients?.some(id => id.toString() === userId.toString())) {
          project.clients.push(userId);
        }
      } else if (invitation.role === "project_manager") {
        project.projectManager = userId;
      } else if (invitation.role === "engineer") {
        if (!project.engineers?.some(id => id.toString() === userId.toString())) {
          project.engineers.push(userId);
        }
      } else if (invitation.role === "contractor") {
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
        } else if (invitation.role === "project_manager") {
          if (project.projectManager?.toString() === userId.toString()) project.projectManager = null;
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
    res.status(500).json({ message: "Failed to respond to invitation" });
  }
};

// uploadBlueprint - Add technical blueprints (Engr only)
export const uploadBlueprint = async (req, res) => {
  try {
    const { title, description, file, version } = req.body;
    if (!file || !title) return res.status(400).json({ message: "Blueprint file and title are required" });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isManager = project.user.toString() === req.user._id.toString() || project.projectManager?.toString() === req.user._id.toString();

    if (!isEngineer && !isManager && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to upload blueprints" });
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
    res.status(500).json({ message: "Server error uploading blueprint" });
  }
};

// PUT update blueprint
export const updateBlueprint = async (req, res) => {
  try {
    const { title, description, version } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isManager = project.user.toString() === req.user._id.toString() || project.projectManager?.toString() === req.user._id.toString();

    if (!isEngineer && !isManager && !isAdmin) return res.status(403).json({ message: "Not authorized" });

    const blueprint = project.blueprints.id ? project.blueprints.id(req.params.blueprintId) : project.blueprints.find(b => b._id.toString() === req.params.blueprintId);
    if (!blueprint) return res.status(404).json({ message: "Blueprint not found" });

    if (title) blueprint.title = title;
    if (description) blueprint.description = description;
    if (version) blueprint.version = version;

    await project.save();
    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    res.status(500).json({ message: "Server error updating blueprint" });
  }
};

// DELETE blueprint
export const deleteBlueprint = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isAdmin = req.user.role === "admin";
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id.toString());
    const isManager = project.user.toString() === req.user._id.toString() || project.projectManager?.toString() === req.user._id.toString();

    if (!isEngineer && !isManager && !isAdmin) return res.status(403).json({ message: "Not authorized" });

    project.blueprints = project.blueprints.filter(bp => bp._id.toString() !== req.params.blueprintId);
    await project.save();
    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    res.status(500).json({ message: "Server error deleting blueprint" });
  }
};

// Check invitation by token (public)
export const checkInvitation = async (req, res) => {
  try {
    const invitation = await ProjectInvitation.findOne({
      invitationToken: req.params.token,
      status: "Pending"
    }).populate("projectId", "title description");

    if (!invitation) return res.status(404).json({ message: "Invitation not found or consumed" });
    res.json(invitation);
  } catch (err) {
    res.status(500).json({ message: "Error checking invitation" });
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

    if (!invitation) return res.status(400).json({ message: "Invalid or consumed invitation" });

    const project = await Project.findById(invitation.projectId);
    if (!project) return res.status(404).json({ message: "Project not found" });

    // Role assignment
    const role = invitation.role;
    if (role === "client") {
      if (!project.clients.includes(req.user._id)) project.clients.push(req.user._id);
    }
    else if (role === "project_manager") project.projectManager = req.user._id;
    else if (role === "engineer" && !project.engineers.includes(req.user._id)) project.engineers.push(req.user._id);
    else if (role === "contractor" && !project.assignedContractors.includes(req.user._id)) project.assignedContractors.push(req.user._id);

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
    res.status(500).json({ message: "Error joining project" });
  }
};
