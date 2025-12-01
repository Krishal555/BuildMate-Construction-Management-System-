// src/services/apiService.js
const API_URL = "http://localhost:5000/api";

/* ============================================================
   Universal Response Handler
============================================================ */
const handleResponse = async (response) => {
  try {
    const isJSON = response.headers.get("content-type")?.includes("application/json");
    const data = isJSON ? await response.json() : null;

    if (!response.ok) return { error: data?.message || "Server returned an error" };
    return data;
  } catch (error) {
    console.error("Response parsing error:", error);
    return { error: "Failed to parse server response" };
  }
};

/* ============================================================
   Auth Header
============================================================ */
const authHeader = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

/* ============================================================
   Generic CRUD Helper
============================================================ */
const crudFetch = async (endpoint, token, method = "GET", body = null) => {
  if (!token) return { error: "Missing token" };
  try {
    const response = await fetch(`${API_URL}/${endpoint}`, {
      method,
      headers: authHeader(token),
      body: body ? JSON.stringify(body) : null,
    });
    return await handleResponse(response);
  } catch (error) {
    return { error: error.message };
  }
};

/* ============================================================
   DASHBOARD STATS
============================================================ */
export const getDashboardStats = (token) => crudFetch("stats", token);

/* ============================================================
   PROJECTS CRUD
============================================================ */
export const getProjects = (token) => crudFetch("projects", token);
export const createProject = (token, projectData) => crudFetch("projects", token, "POST", projectData);
export const updateProject = (token, id, projectData) => crudFetch(`projects/${id}`, token, "PUT", projectData);
export const deleteProject = (token, id) => crudFetch(`projects/${id}`, token, "DELETE");

/* ============================================================
   MATERIALS CRUD
============================================================ */
export const getMaterials = (token) => crudFetch("materials", token);
export const createMaterial = (token, materialData) => crudFetch("materials", token, "POST", materialData);
export const updateMaterial = (token, id, materialData) => crudFetch(`materials/${id}`, token, "PUT", materialData);
export const deleteMaterial = (token, id) => crudFetch(`materials/${id}`, token, "DELETE");

/* ============================================================
   SUPPLIERS CRUD
============================================================ */
export const getSuppliers = (token) => crudFetch("suppliers", token);
export const createSupplier = (token, supplierData) => crudFetch("suppliers", token, "POST", supplierData);
export const updateSupplier = (token, id, supplierData) => crudFetch(`suppliers/${id}`, token, "PUT", supplierData);
export const deleteSupplier = (token, id) => crudFetch(`suppliers/${id}`, token, "DELETE");

/* ============================================================
   PURCHASE REQUESTS CRUD 
============================================================ */
export const getPurchaseRequests = (token) =>
  crudFetch("purchase-requests", token);

export const createPurchaseRequest = (token, requestData) =>
  crudFetch("purchase-requests", token, "POST", requestData);

export const updatePurchaseRequest = (token, id, requestData) =>
  crudFetch(`purchase-requests/${id}`, token, "PUT", requestData);

export const deletePurchaseRequest = (token, id) =>
  crudFetch(`purchase-requests/${id}`, token, "DELETE");
