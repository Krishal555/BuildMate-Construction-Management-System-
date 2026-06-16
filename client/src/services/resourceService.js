import api from "./apiClient.js";

const resourceFetch = async (promise) => {
  const result = await promise;
  if (!result.success) {
    throw new Error(result.message || "Request failed");
  }
  return result.data || result;
};

export const getCompanies = (token) =>
  resourceFetch(api.get("companies"));
export const createCompany = (data, token) =>
  resourceFetch(api.post("companies", data));
export const updateCompany = (id, data, token) =>
  resourceFetch(api.put(`companies/${id}`, data));
export const deleteCompany = (id, token) =>
  resourceFetch(api.delete(`companies/${id}`));

export const getMaterials = (token) =>
  resourceFetch(api.get("materials"));
export const createMaterial = (data, token) =>
  resourceFetch(api.post("materials", data));
export const updateMaterial = (id, data, token) =>
  resourceFetch(api.put(`materials/${id}`, data));
export const deleteMaterial = (id, token) =>
  resourceFetch(api.delete(`materials/${id}`));

export const getGlobalMaterials = (token, params = {}) =>
  resourceFetch(api.get("suppliers/global/materials", params));

export const getSuppliers = (token) =>
  resourceFetch(api.get("suppliers"));
export const createSupplier = (data, token) =>
  resourceFetch(api.post("suppliers", data));
export const updateSupplier = (id, data, token) =>
  resourceFetch(api.put(`suppliers/${id}`, data));
export const deleteSupplier = (id, token) =>
  resourceFetch(api.delete(`suppliers/${id}`));

export const createPrice = (data, token) =>
  resourceFetch(api.post("suppliers/catalog", data));
export const updatePrice = (id, data, token) =>
  resourceFetch(api.put(`suppliers/catalog/${id}`, data));
export const deletePrice = (id, token) =>
  resourceFetch(api.delete(`suppliers/catalog/${id}`));

export const getGlobalResources = (token) =>
  resourceFetch(api.get("suppliers/global/resources"));

export const getUsers = (token) =>
  resourceFetch(api.get("users"));
export const deleteUser = (id, token) =>
  resourceFetch(api.delete(`users/${id}`));

export const getAuditLogs = (token) =>
  resourceFetch(api.get("reports/audit-logs"));
export const deleteAuditLog = (id, token) =>
  resourceFetch(api.delete(`reports/audit-logs/${id}`));
