/**
 * Project Permission & Role Helpers
 * Encapsulates all access and RBAC logic for BuildMate projects.
 * Supports legacy database arrays (clients, engineers, assignedContractors)
 * to maintain complete backward compatibility.
 */

/**
 * Checks if the user is the project owner.
 * Admins are automatically treated as owners for bypass purposes when a full user object is passed.
 * Supports legacy data by falling back to the creator field (project.user).
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if owner (or admin bypass), false otherwise.
 */
export const isProjectOwner = (project, user) => {
  if (!project || !user) return false;

  // Admin bypass
  if (typeof user === "object" && user.role === "admin") {
    return true;
  }

  const userId = (user._id || user.userId || user).toString();
  const ownerId = (project.owner || project.user)?.toString();

  return ownerId === userId;
};

/**
 * Checks if the user is an active collaborator on the project.
 * Supports legacy arrays (engineers, clients, assignedContractors) for seamless compatibility.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if active collaborator, false otherwise.
 */
export const isProjectCollaborator = (project, user) => {
  if (!project || !user) return false;

  const userId = (user._id || user.userId || user).toString();

  // 1. Check new collaborators array
  if (Array.isArray(project.collaborators)) {
    const inCollab = project.collaborators.some(
      (c) => c && c.user && c.user.toString() === userId
    );
    if (inCollab) return true;
  }

  // 2. Fallback to legacy arrays
  const inEngineers = Array.isArray(project.engineers) && project.engineers.some((id) => id && id.toString() === userId);
  const inClients = Array.isArray(project.clients) && project.clients.some((id) => id && id.toString() === userId);
  const inContractors = Array.isArray(project.assignedContractors) && project.assignedContractors.some((id) => id && id.toString() === userId);

  return inEngineers || inClients || inContractors;
};

/**
 * Retrieves the collaborator's role inside the project.
 * Resolves priority order: Admin -> Owner -> New Collaborator -> Legacy arrays fallback.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {String|Null} The role name ('admin', 'owner', 'engineer', 'contractor', 'client') or null.
 */
export const getCollaboratorRole = (project, user) => {
  if (!project || !user) return null;

  // 1. Check if user is system admin
  if (typeof user === "object" && user.role === "admin") {
    return "admin";
  }

  const userId = (user._id || user.userId || user).toString();

  // 2. Check if user is owner (actual owner, excluding admin bypass)
  const ownerId = (project.owner || project.user)?.toString();
  if (ownerId === userId) {
    return "owner";
  }

  // 3. Check new collaborators array
  if (Array.isArray(project.collaborators)) {
    const collab = project.collaborators.find(
      (c) => c && c.user && c.user.toString() === userId
    );
    if (collab) return collab.role;
  }

  // 4. Fallback to legacy arrays
  if (Array.isArray(project.engineers) && project.engineers.some((id) => id && id.toString() === userId)) {
    return "engineer";
  }
  if (Array.isArray(project.assignedContractors) && project.assignedContractors.some((id) => id && id.toString() === userId)) {
    return "contractor";
  }
  if (Array.isArray(project.clients) && project.clients.some((id) => id && id.toString() === userId)) {
    return "client";
  }

  return null;
};

/**
 * Validates if a user can view/read a project.
 * Allowed: System Admins, Project Owner, Active Collaborators.
 * Denied: Pending invitation users, removed users, outsiders.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if allowed, false otherwise.
 */
export const canViewProject = (project, user) => {
  if (!project || !user) return false;
  if (typeof user === "object" && user.role === "admin") return true;
  if (isProjectOwner(project, user)) return true;

  return isProjectCollaborator(project, user);
};

/**
 * Validates if a user can edit/update a project.
 * Allowed: System Admins, Project Owner, Engineers, Contractors.
 * Denied: Clients, pending users, outsiders.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if allowed, false otherwise.
 */
export const canEditProject = (project, user) => {
  if (!project || !user) return false;
  if (typeof user === "object" && user.role === "admin") return true;
  if (isProjectOwner(project, user)) return true;

  const role = getCollaboratorRole(project, user);
  return role === "engineer" || role === "contractor";
};

/**
 * Validates if a user can delete a project.
 * Allowed: System Admins, Project Owner only.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if allowed, false otherwise.
 */
export const canDeleteProject = (project, user) => {
  if (!project || !user) return false;
  if (typeof user === "object" && user.role === "admin") return true;

  return isProjectOwner(project, user);
};

/**
 * Validates if a user can manage collaborator invitations or removals.
 * Allowed: System Admins, Project Owner only.
 *
 * @param {Object} project - The project document.
 * @param {Object|String} user - The user object or user ID.
 * @returns {Boolean} True if allowed, false otherwise.
 */
export const canManageCollaborators = (project, user) => {
  if (!project || !user) return false;
  if (typeof user === "object" && user.role === "admin") return true;

  return isProjectOwner(project, user);
};

export default {
  isProjectOwner,
  isProjectCollaborator,
  getCollaboratorRole,
  canViewProject,
  canEditProject,
  canDeleteProject,
  canManageCollaborators,
};
