import ProjectMember from "../models/ProjectMember.js";
import Project from "../models/Project.js";

/**
 * Fetches all user IDs with accepted membership for a project.
 * Only returns users who have status === "Accepted" in project_members.
 * @param {string|ObjectId} projectId 
 * @param {string|ObjectId} excludeUserId (Optional) User to exclude (usually the one who took the action)
 * @returns {Promise<string[]>} Array of unique User IDs
 */
export const getProjectTeamIds = async (projectId, excludeUserId = null) => {
  try {
    if (!projectId) return [];

    // Get all accepted members for this project
    const members = await ProjectMember.find({
      projectId,
      status: "Accepted",
    }).select("userId").lean();

    const ids = new Set();

    members.forEach((m) => {
      if (m.userId) ids.add(m.userId.toString());
    });

    // Also include the project owner
    const project = await Project.findById(projectId).select("owner user").lean();
    if (project) {
      const ownerId = project.owner || project.user;
      if (ownerId) ids.add(ownerId.toString());
    }

    // Exclude the person who triggered the event
    if (excludeUserId) {
      ids.delete(excludeUserId.toString());
    }

    return Array.from(ids);
  } catch (err) {
    console.error("Error fetching project team IDs:", err);
    return [];
  }
};
