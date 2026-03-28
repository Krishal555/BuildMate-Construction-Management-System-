// src/services/dashboardService.js
const API_URL = "http://localhost:5000/api";

/* ============================================================
   Universal Response Handler
============================================================ */
export const handleResponse = async (response) => {
  const isJSON = response.headers.get("content-type")?.includes("application/json");
  const data = isJSON ? await response.json() : null;

  if (!response.ok) {
    throw new Error(data?.message || "Server returned an error");
  }
  return data;
};

/* ============================================================
   Auth Header
============================================================ */
export const authHeader = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

/* ============================================================
   Generic CRUD Helper
============================================================ */
export const crudFetch = async (endpoint, token, method = "GET", body = null) => {
  if (!token) throw new Error("Missing token");
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method,
    headers: authHeader(token),
    body: body ? JSON.stringify(body) : null,
  });
  return await handleResponse(response);
};

/* ============================================================
   DASHBOARD STATS
============================================================ */
export const getDashboardStats = (token) => crudFetch("stats", token);

/* ============================================================
   PROJECTS CRUD
============================================================ */
export const getProjects = (token) => crudFetch("projects", token);
export const getProjectById = (token, id) => crudFetch(`projects/${id}`, token);
export const createProject = (token, projectData) => crudFetch("projects", token, "POST", projectData);
export const updateProject = (token, id, projectData) => crudFetch(`projects/${id}`, token, "PUT", projectData);
export const deleteProject = (token, id) => crudFetch(`projects/${id}`, token, "DELETE");
export const inviteStakeholder = (token, projectId, email, role) =>
  crudFetch(`projects/${projectId}/invite`, token, "POST", { email, role });
export const joinProjectByCode = (token, inviteCode) =>
  crudFetch("projects/join/project", token, "POST", { inviteCode });
export const checkInvitation = (inviteToken) => fetch(`${API_URL}/projects/invitation/${inviteToken}`).then(res => res.json());
export const joinProjectByToken = (token, inviteToken) => crudFetch("projects/join/token", token, "POST", { inviteToken });
export const getUserInvitations = (token) => crudFetch("projects/invitations/me", token);
export const respondToInvitation = (token, invitationId, status) => crudFetch(`projects/invitations/${invitationId}/respond`, token, "POST", { status });

/* ============================================================
   DAILY MATERIAL LOGS
============================================================ */
export const getDailyLogs = (token, projectId) => crudFetch(`daily-logs/project/${projectId}`, token);
export const createDailyLog = (token, logData) => crudFetch("daily-logs", token, "POST", logData);

/* ============================================================
   PROJECT MATERIALS CRUD
============================================================ */
export const getProjectMaterials = (token, projectId) => crudFetch(`projects/${projectId}/materials`, token);
export const addMaterialToProject = (token, projectId, materialData) =>
  crudFetch(`projects/${projectId}/materials`, token, "POST", materialData);
export const updateProjectMaterial = (token, projectId, materialId, materialData) =>
  crudFetch(`projects/${projectId}/materials/${materialId}`, token, "PUT", materialData);
export const removeMaterialFromProject = (token, projectId, materialId) =>
  crudFetch(`projects/${projectId}/materials/${materialId}`, token, "DELETE");

/* ============================================================
   MATERIALS CRUD (like GlobalResources.jsx uses)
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
   SUPPLIER PRICE LISTS (if needed for your application)
============================================================ */
export const getSupplierPriceList = (token, supplierId) => crudFetch(`suppliers/${supplierId}/prices`, token);
export const updateSupplierPriceList = (token, supplierId, priceData) =>
  crudFetch(`suppliers/${supplierId}/prices`, token, "PUT", priceData);
export const getMaterialSupplierPrice = (token, materialId, supplierId) =>
  crudFetch(`materials/${materialId}/suppliers/${supplierId}/price`, token);

/* ============================================================
   PURCHASE REQUESTS CRUD 
============================================================ */
export const getPurchaseRequests = (token) => crudFetch("purchase-requests", token);
export const createPurchaseRequest = (token, requestData) => crudFetch("purchase-requests", token, "POST", requestData);
export const updatePurchaseRequest = (token, id, requestData) => crudFetch(`purchase-requests/${id}`, token, "PUT", requestData);
export const deletePurchaseRequest = (token, id) => crudFetch(`purchase-requests/${id}`, token, "DELETE");

/* ============================================================
   KHALTI PAYMENTS
============================================================ */
export const initiateKhaltiPayment = (token, requestId) => crudFetch("payment/initiate", token, "POST", { requestId });
export const verifyKhaltiPayment = (token, pidx) => crudFetch("payment/verify", token, "POST", { pidx });

/* ============================================================
   GLOBAL RESOURCES (like in GlobalResources.jsx)
============================================================ */
export const getCompanies = (token) => crudFetch("companies", token);
export const getGlobalResources = (token) => crudFetch("resources", token);
export const createPrice = (token, priceData) => crudFetch("resources", token, "POST", priceData);
export const updatePrice = (token, id, priceData) => crudFetch(`resources/${id}`, token, "PUT", priceData);
export const deletePrice = (token, id) => crudFetch(`resources/${id}`, token, "DELETE");

/* ============================================================
   INVENTORY/STOCK MANAGEMENT
============================================================ */
export const getInventory = (token) => crudFetch("inventory", token);
export const updateInventory = (token, materialId, stockData) =>
  crudFetch(`inventory/${materialId}`, token, "PUT", stockData);
export const getLowStockAlerts = (token) => crudFetch("inventory/alerts/low-stock", token);
export const getOutOfStockAlerts = (token) => crudFetch("inventory/alerts/out-of-stock", token);

/* ============================================================
   CATEGORIES
============================================================ */
export const getCategories = (token) => crudFetch("categories", token);
export const createCategory = (token, categoryData) => crudFetch("categories", token, "POST", categoryData);

/* ============================================================
   USERS & AUTH
============================================================ */
export const getUsers = (token) => crudFetch("users", token);
export const getUserProfile = (token, userId) => crudFetch(`users/${userId}`, token);
export const updateUserProfile = (token, userId, userData) => crudFetch(`users/${userId}`, token, "PUT", userData);

/* ============================================================
   REPORTS & ANALYTICS
============================================================ */
export const getMaterialUsageReport = (token, startDate, endDate) =>
  crudFetch(`reports/material-usage?start=${startDate}&end=${endDate}`, token);
export const getProjectExpenseReport = (token, projectId) =>
  crudFetch(`reports/projects/${projectId}/expenses`, token);
export const getSupplierPerformanceReport = (token, supplierId) =>
  crudFetch(`reports/suppliers/${supplierId}/performance`, token);

/* ============================================================
   FILE UPLOADS (for material images, documents, etc.)
============================================================ */
export const uploadFile = async (token, file, type = "material") => {
  if (!token) throw new Error("Missing token");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);

  const response = await fetch(`${API_URL}/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return await handleResponse(response);
};

/* ============================================================
   BULK OPERATIONS
============================================================ */
export const bulkCreateMaterials = (token, materialsData) =>
  crudFetch("materials/bulk", token, "POST", materialsData);
export const bulkUpdateMaterials = (token, materialsData) =>
  crudFetch("materials/bulk", token, "PUT", materialsData);

/* ============================================================
   NOTIFICATIONS & ALERTS
============================================================ */
export const getNotifications = (token) => crudFetch("notifications", token);
export const markNotificationAsRead = (token, notificationId) =>
  crudFetch(`notifications/${notificationId}/read`, token, "PUT");
export const clearAllNotifications = (token) => crudFetch("notifications/clear", token, "DELETE");

/* ============================================================
   AUDIT LOGS
============================================================ */
export const getAuditLogs = (token, page = 1, limit = 50) =>
  crudFetch(`audit-logs?page=${page}&limit=${limit}`, token);

/* ============================================================
   BACKUP & EXPORT
============================================================ */
export const exportData = (token, type = "all") =>
  crudFetch(`export/${type}`, token);
export const importData = (token, importData) =>
  crudFetch("import", token, "POST", importData);