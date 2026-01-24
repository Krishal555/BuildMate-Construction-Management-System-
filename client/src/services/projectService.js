// src/services/projectService.js
import { crudFetch } from "./dashboardService.js";

/* ============================================================
   PROJECTS CRUD
============================================================ */
export const getProjects = (token) => crudFetch("projects", token);
export const createProject = (token, projectData) => crudFetch("projects", token, "POST", projectData);
export const updateProject = (token, id, projectData) => crudFetch(`projects/${id}`, token, "PUT", projectData);
export const deleteProject = (token, id) => crudFetch(`projects/${id}`, token, "DELETE");
