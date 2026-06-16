import api from "./apiClient.js";

const collabFetch = async (endpoint, method = "GET", body = null) => {
  let result;
  switch (method) {
    case "GET":
      result = await api.get(endpoint);
      break;
    case "POST":
      result = await api.post(endpoint, body);
      break;
    case "DELETE":
      result = await api.delete(endpoint);
      break;
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
  if (!result.success) {
    throw new Error(result.message || "Request failed");
  }
  return result.data || result;
};

export const searchUsers = (query, role) =>
  collabFetch(`users?search=${encodeURIComponent(query)}${role ? `&role=${role}` : ""}`);

export const fetchProjectCollaborators = (projectId) =>
  collabFetch(`projects/${projectId}/collaborators`);

export const inviteCollaborator = (projectId, userId, role) =>
  collabFetch(`projects/${projectId}/invitations`, "POST", { userId, role });

export const removeCollaborator = (projectId, userId) =>
  collabFetch(`projects/${projectId}/collaborators/${userId}`, "DELETE");
