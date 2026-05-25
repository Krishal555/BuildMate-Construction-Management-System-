import Project from "../models/Project.js";
import ProjectMember from "../models/ProjectMember.js";
import User from "../models/User.js";

const INVITER_ROLES = new Set(["admin", "engineer", "contractor", "project_manager"]);
const INVITABLE_ROLES = new Set(["client", "engineer", "supplier", "contractor", "project_manager"]);

const isAssignedToProject = (project, userId) => {
  const id = String(userId);
  return (
    String(project.user || "") === id ||
    String(project.projectManager || "") === id ||
    (project.engineers || []).some((member) => String(member) === id) ||
    (project.assignedContractors || []).some((member) => String(member) === id)
  );
};

/**
 * Controller to invite a user to a project.
 * Only project owner or admin can invite.
 * Input: projectId, userId, roleInProject
 */
export const inviteToProject = async (req, res) => {
  try {
    const { projectId, userId, roleInProject } = req.body;

    // 1. Validate inputs
    if (!projectId || !userId || !roleInProject) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: projectId, userId, and roleInProject are required."
      });
    }

    if (!INVITABLE_ROLES.has(roleInProject)) {
      return res.status(400).json({
        success: false,
        message: "Invalid roleInProject."
      });
    }

    // 2. Fetch project and check ownership/permission
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found."
      });
    }

    const currentUserId = req.user._id || req.user.userId;
    const isAdmin = req.user.role === "admin" || req.user.role === "ADMIN";
    const canInviteByRole = INVITER_ROLES.has(req.user.role);
    const acceptedMembership = await ProjectMember.findOne({
      projectId,
      userId: currentUserId,
      status: "Accepted",
      roleInProject: { $in: ["engineer", "contractor", "project_manager", "admin"] }
    }).lean();

    if (!isAdmin && (!canInviteByRole || (!isAssignedToProject(project, currentUserId) && !acceptedMembership))) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Only assigned engineers, contractors, project managers, or admins can invite members."
      });
    }

    // 3. Verify user to invite exists
    const userToInvite = await User.findById(userId);
    if (!userToInvite) {
      return res.status(404).json({
        success: false,
        message: "User to invite not found."
      });
    }

    // 4. Check for existing membership/invitation
    const invitation = await ProjectMember.findOneAndUpdate(
      { projectId, userId },
      { roleInProject, status: "Pending" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json({
      success: true,
      message: "User successfully invited to the project.",
      data: invitation
    });
  } catch (err) {
    console.error("Invite to Project Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Server error while sending project invitation.",
      error: err.message
    });
  }
};
