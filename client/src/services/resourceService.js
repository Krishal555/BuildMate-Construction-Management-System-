// src/services/resourceService.js
import axios from "axios";

const API = axios.create({ baseURL: "/api" });

// -------------------- Companies --------------------
export const getCompanies = (token) =>
  API.get("/companies", { headers: { Authorization: `Bearer ${token}` } });
export const createCompany = (data, token) =>
  API.post("/companies", data, { headers: { Authorization: `Bearer ${token}` } });
export const updateCompany = (id, data, token) =>
  API.put(`/companies/${id}`, data, { headers: { Authorization: `Bearer ${token}` } });
export const deleteCompany = (id, token) =>
  API.delete(`/companies/${id}`, { headers: { Authorization: `Bearer ${token}` } });

// -------------------- Materials --------------------
export const getMaterials = (token) =>
  API.get("/materials", { headers: { Authorization: `Bearer ${token}` } });
export const createMaterial = (data, token) =>
  API.post("/materials", data, { headers: { Authorization: `Bearer ${token}` } });
export const updateMaterial = (id, data, token) =>
  API.put(`/materials/${id}`, data, { headers: { Authorization: `Bearer ${token}` } });
export const deleteMaterial = (id, token) =>
  API.delete(`/materials/${id}`, { headers: { Authorization: `Bearer ${token}` } });

// Admin-created global materials (used in supplier listing form dropdown)
export const getGlobalMaterials = (token, params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return API.get(`/suppliers/global/materials${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
};


// -------------------- Suppliers --------------------
export const getSuppliers = (token) =>
  API.get("/suppliers", { headers: { Authorization: `Bearer ${token}` } });
export const createSupplier = (data, token) =>
  API.post("/suppliers", data, { headers: { Authorization: `Bearer ${token}` } });
export const updateSupplier = (id, data, token) =>
  API.put(`/suppliers/${id}`, data, { headers: { Authorization: `Bearer ${token}` } });
export const deleteSupplier = (id, token) =>
  API.delete(`/suppliers/${id}`, { headers: { Authorization: `Bearer ${token}` } });

// -------------------- Prices / Catalog --------------------
export const createPrice = (data, token) =>
  API.post("/suppliers/catalog", data, { headers: { Authorization: `Bearer ${token}` } });
export const updatePrice = (id, data, token) =>
  API.put(`/suppliers/catalog/${id}`, data, { headers: { Authorization: `Bearer ${token}` } });
export const deletePrice = (id, token) =>
  API.delete(`/suppliers/catalog/${id}`, { headers: { Authorization: `Bearer ${token}` } });

// 🌍 Global resources (viewable by all)
export const getGlobalResources = (token) => {
  const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
  return API.get("/suppliers/global/resources", config);
};

// -------------------- Users (Admin only) --------------------
export const getUsers = (token) =>
  API.get("/users", { headers: { Authorization: `Bearer ${token}` } });
export const deleteUser = (id, token) =>
  API.delete(`/users/${id}`, { headers: { Authorization: `Bearer ${token}` } });

// -------------------- Audit Logs (Admin only) --------------------
export const getAuditLogs = (token) =>
  API.get("/reports/audit-logs", { headers: { Authorization: `Bearer ${token}` } });
export const deleteAuditLog = (id, token) =>
  API.delete(`/reports/audit-logs/${id}`, { headers: { Authorization: `Bearer ${token}` } });
