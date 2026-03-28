import Project from "../models/Project.js";
import Material from "../models/Material.js";
import User from "../models/User.js";
import { logActivity } from "../utils/logger.js";
import ProjectInvitation from "../models/ProjectInvitation.js";
import { sendEmail } from "../utils/sendEmail.js";

// GET /api/projects - Get projects belonging to user (or all if admin)
export const getProjects = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? {}
      : {
        $or: [
          { user: req.user._id },
          { client: req.user._id },
          { projectManager: req.user._id },
          { engineers: req.user._id }
        ]
      };
    const projects = await Project.find(query)
      .sort({ createdAt: -1 })
      .populate("client", "name role")
      .populate("projectManager", "name role")
      .populate("engineers", "name role");

    res.json({ projects });
  } catch (err) {
    console.error("Error fetching projects:", err);
    res.status(500).json({ message: "Failed to fetch projects" });
  }
};

// GET single project
export const getProjectById = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : {
        _id: req.params.id,
        $or: [
          { user: req.user._id },
          { client: req.user._id },
          { projectManager: req.user._id },
          { engineers: req.user._id }
        ]
      };

    const project = await Project.findOne(query)
      .populate("client", "name email phone company")
      .populate("projectManager", "name email phone company")
      .populate("engineers", "name email phone company");

    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json(project);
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

  const invitationCode = Math.floor(100000 + Math.random() * 900000).toString();
  const invitation = await ProjectInvitation.findOneAndUpdate(
    { projectId, email: targetUser.email.toLowerCase(), role },
    {
      invitationCode,
      status: "Pending",
      invitationToken: Math.random().toString(36).substring(2) + Date.now().toString(36)
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Notify the invited user via email
  try {
    await sendEmail(targetUser.email, "projectInvitation", {
      projectTitle: project.title,
      role,
      inviteCode: invitation.invitationCode,
      joinLink: `http://localhost:5173/join-project?token=${invitation.invitationToken}`,
    });
  } catch (emailErr) {
    console.warn("Auto-invite email failed (non-fatal):", emailErr.message);
  }
};

// CREATE project
export const createProject = async (req, res) => {
  try {
    const { client, projectManager, engineers, ...createData } = req.body;

    if (createData.startDate === "") createData.startDate = null;
    if (createData.endDate === "") createData.endDate = null;
    if (createData.budget === "") createData.budget = 0;

    const project = await Project.create({
      ...createData,
      user: req.user._id,
    });

    if (client && client !== "") await autoInviteStakeholder(project._id, "client", client);
    if (projectManager && projectManager !== "") await autoInviteStakeholder(project._id, "project_manager", projectManager);

    if (Array.isArray(engineers)) {
      for (const engId of engineers) {
        if (engId && engId !== "") await autoInviteStakeholder(project._id, "engineer", engId);
      }
    }

    await logActivity(req.user._id, "Project Created", `Project "${project.title}" was created.`);

    res.status(201).json(project);
  } catch (err) {
    console.error("Error creating project:", err);
    res.status(500).json({ message: "Failed to create project" });
  }
};

// UPDATE project
export const updateProject = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : {
        _id: req.params.id,
        $or: [
          { user: req.user._id },
          { projectManager: req.user._id }
        ]
      };

    // Prevent direct assignment of stakeholders from edit form
    const { client, projectManager, engineers, ...updateData } = req.body;

    if (updateData.startDate === "") updateData.startDate = null;
    if (updateData.endDate === "") updateData.endDate = null;
    if (updateData.budget === "") updateData.budget = 0;

    const project = await Project.findOneAndUpdate(
      query,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate("client", "name")
      .populate("projectManager", "name")
      .populate("engineers", "name");

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }

    // Auto invite newly selected stakeholders
    const currentClientStr = project.client?._id?.toString() || project.client?.toString();
    if (client && client !== "" && client !== currentClientStr) await autoInviteStakeholder(project._id, "client", client);

    const currentPmStr = project.projectManager?._id?.toString() || project.projectManager?.toString();
    if (projectManager && projectManager !== "" && projectManager !== currentPmStr) await autoInviteStakeholder(project._id, "project_manager", projectManager);

    if (Array.isArray(engineers)) {
      for (const engId of engineers) {
        const engExists = project.engineers?.some(e => (e._id?.toString() || e.toString()) === engId);
        if (engId && engId !== "" && !engExists) {
          await autoInviteStakeholder(project._id, "engineer", engId);
        }
      }
    }

    res.json(project);
  } catch (err) {
    console.error("Error updating project:", err);
    res.status(500).json({ message: "Failed to update project" });
  }
};

// DELETE project
export const deleteProject = async (req, res) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, user: req.user._id };

    const project = await Project.findOneAndDelete(query);

    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }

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
    const query = req.user.role === "admin"
      ? { _id: req.params.projectId }
      : {
        _id: req.params.projectId,
        $or: [
          { user: req.user._id },
          { client: req.user._id },
          { projectManager: req.user._id },
          { engineers: req.user._id }
        ]
      };

    const project = await Project.findOne(query)
      .populate("materials.material", "name unit code")
      .populate("materials.supplier", "name email company");

    if (!project) return res.status(404).json({ message: "Project not found" });

    res.json(project.materials);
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
    res.status(201).json(project.materials[project.materials.length - 1]);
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
    res.json(project.materials[itemIndex]);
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
    const { email, role } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) return res.status(404).json({ message: "Project not found" });

    // Verify user has permission (only project creator or admin)
    if (req.user.role !== "admin" && project.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized to invite stakeholders" });
    }

    const invitationCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Create invitation record and get token
    const invitation = await ProjectInvitation.findOneAndUpdate(
      { projectId: project._id, email: email ? email.toLowerCase() : null, role },
      { invitationCode, status: "Pending" },
      { upsert: true, new: true }
    );

    // Send Email ONLY if email is provided
    if (email) {
      await sendEmail(email, "projectInvitation", {
        projectTitle: project.title,
        role,
        inviteCode: invitation.invitationCode,
        joinLink: `http://localhost:5173/join-project?token=${invitation.invitationToken}`,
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
        link: `http://localhost:5173/join-project?token=${invitation.invitationToken}`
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
      project.client = userId;
    } else if (invitation.role === "project_manager") {
      project.projectManager = userId;
    } else if (invitation.role === "engineer") {
      // Avoid duplicates using string comparison
      if (!project.engineers.some(id => id.toString() === userId.toString())) {
        project.engineers.push(userId);
      }
    }

    await project.save();

    // Mark invitation as accepted
    invitation.status = "Accepted";
    await invitation.save();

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

// GET /api/projects/invitation/:token (Public)
export const checkInvitation = async (req, res) => {
  try {
    const invitation = await ProjectInvitation.findOne({
      invitationToken: req.params.token,
      status: "Pending",
    }).populate("projectId", "title description");

    if (!invitation) return res.status(404).json({ message: "Invitation not found or expired" });

    res.json(invitation);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/projects/join/token (Protected)
export const joinProjectByToken = async (req, res) => {
  try {
    const { inviteToken } = req.body;
    const invitation = await ProjectInvitation.findOne({
      invitationToken: inviteToken,
      status: "Pending",
    });

    if (!invitation) return res.status(400).json({ message: "Invalid token" });

    const project = await Project.findById(invitation.projectId);
    const userId = req.user._id;

    if (invitation.role === "client") project.client = userId;
    else if (invitation.role === "project_manager") project.projectManager = userId;
    else if (invitation.role === "engineer") {
      if (!project.engineers?.some(id => id.toString() === userId.toString())) {
        project.engineers.push(userId);
      }
    }

    await project.save();
    invitation.status = "Accepted";
    await invitation.save();

    res.json({ success: true, message: `Joined ${project.title}` });
  } catch (err) {
    res.status(500).json({ message: "Failed to join" });
  }
};

// uploadBlueprint - Add technical blueprints (Engr only)
export const uploadBlueprint = async (req, res) => {
  try {
    const { blueprint } = req.body; // Base64 or URL
    if (!blueprint) return res.status(400).json({ message: "Blueprint content required" });

    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    // Auth check: Is owner, PM or in engineers list?
    const isEngineer = project.engineers?.some(id => id.toString() === req.user._id);
    const isManager = project.user.toString() === req.user._id || project.projectManager?.toString() === req.user._id;

    if (!isEngineer && !isManager) {
      return res.status(403).json({ message: "Not authorized to upload blueprints" });
    }

    project.blueprints.push(blueprint);
    await project.save();

    res.json({ success: true, blueprints: project.blueprints });
  } catch (err) {
    console.error("Blueprint Error:", err);
    res.status(500).json({ message: "Server error uploading blueprint" });
  }
};

// GET /api/projects/invitations/me
export const getUserInvitations = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const invitations = await ProjectInvitation.find({
      email: user.email.toLowerCase(),
    }).populate("projectId", "title description location budget");

    res.json({ invitations });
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
        project.client = userId;
      } else if (invitation.role === "project_manager") {
        project.projectManager = userId;
      } else if (invitation.role === "engineer") {
        if (!project.engineers?.some(id => id.toString() === userId.toString())) {
          project.engineers.push(userId);
        }
      }

      await project.save();
      await logActivity(userId, "Joined Project", `Joined "${project.title}" as ${invitation.role}`);
    }

    invitation.status = status;
    await invitation.save();

    res.json({ success: true, message: `Invitation ${status.toLowerCase()}` });
  } catch (err) {
    console.error("Respond Invitation Error:", err);
    res.status(500).json({ message: "Failed to respond to invitation" });
  }
};
