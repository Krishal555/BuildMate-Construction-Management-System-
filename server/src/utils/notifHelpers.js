import Project from "../models/Project.js";
import Contractor from "../models/Contractor.js";

/**
 * Fetches all user IDs associated with a project team.
 * Includes: Owner, PM, Clients, Engineers, and the assigned Contractor's owner.
 * @param {string|ObjectId} projectId 
 * @param {string|ObjectId} excludeUserId (Optional) User to exclude (usually the one who took the action)
 * @returns {Promise<string[]>} Array of unique User IDs
 */
export const getProjectTeamIds = async (projectId, excludeUserId = null) => {
  try {
    const project = await Project.findById(projectId);
    
    if (!project) return [];

    const ids = new Set();
    
    // 1. Owner
    if (project.user) ids.add(project.user.toString());
    
    // 2. Project Manager
    if (project.projectManager) ids.add(project.projectManager.toString());
    
    // 3. Clients
    if (Array.isArray(project.clients)) {
      project.clients.forEach(c => ids.add(c.toString()));
    }
    
    // 4. Engineers
    if (Array.isArray(project.engineers)) {
      project.engineers.forEach(e => ids.add(e.toString()));
    }
    
    // 5. Contractors (directly User IDs now)
    if (Array.isArray(project.assignedContractors)) {
      project.assignedContractors.forEach(c => ids.add(c.toString()));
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
