import api from "./apiClient.js";

const projFetch = async (promise) => {
  const result = await promise;
  if (!result.success) {
    throw new Error(result.message || "Request failed");
  }
  return result.data || result;
};

export const getProjects = (token) => projFetch(api.get("projects"));
export const createProject = (token, projectData) => projFetch(api.post("projects", projectData));
export const updateProject = (token, id, projectData) => projFetch(api.put(`projects/${id}`, projectData));
export const deleteProject = (token, id) => projFetch(api.delete(`projects/${id}`));
