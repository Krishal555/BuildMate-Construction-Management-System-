// src/services/dashboardService.js
const API_URL = "/api";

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
export const inviteStakeholder = (token, projectId, email, role, userId = null) =>
  crudFetch(`projects/${projectId}/invite`, token, "POST", { email, role, ...(userId && { userId }) });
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
   MATERIALS CRUD
============================================================ */
export const getMaterials = (token) => crudFetch("materials", token);
export const getMaterialsByProject = (token, projectId) => crudFetch(`materials?projectId=${projectId}`, token);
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
export const getPurchaseRequests = (token, filters = {}) => {
  const queryString = new URLSearchParams(filters).toString();
  return crudFetch(queryString ? `purchase-requests?${queryString}` : "purchase-requests", token);
};
export const getPurchaseRequest = (token, id) => crudFetch(`purchase-requests/${id}`, token);
export const createPurchaseRequest = (token, requestData) => crudFetch("purchase-requests", token, "POST", requestData);
export const updatePurchaseRequest = (token, id, requestData) => crudFetch(`purchase-requests/${id}`, token, "PUT", requestData);
export const deletePurchaseRequest = (token, id) => crudFetch(`purchase-requests/${id}`, token, "DELETE");

// Supplier workflow actions
export const acceptPurchaseRequest = (token, id, notes = "") => 
  crudFetch(`purchase-requests/${id}/accept`, token, "POST", { notes });
export const rejectPurchaseRequest = (token, id, reason = "", notes = "") => 
  crudFetch(`purchase-requests/${id}/reject`, token, "POST", { reason, notes });

// Payment request stage actions
export const createPaymentRequest = (token, id, notes = "") => 
  crudFetch(`purchase-requests/${id}/payment-request`, token, "POST", { notes });
export const approvePaymentRequest = (token, id, notes = "") => 
  crudFetch(`purchase-requests/${id}/payment-request/approve`, token, "POST", { notes });
export const rejectPaymentRequest = (token, id, reason = "", notes = "") => 
  crudFetch(`purchase-requests/${id}/payment-request/reject`, token, "POST", { reason, notes });

// Payment workflow actions
export const processCashPayment = (token, id, notes = "") => 
  crudFetch(`purchase-requests/${id}/pay/cash`, token, "POST", { notes });
export const verifyCashPayment = (token, id, notes = "") => 
  crudFetch(`purchase-requests/${id}/verify-cash`, token, "POST", { notes });

// Supplier dashboard stats
export const getSupplierDashboardStats = (token) => crudFetch("purchase-requests/stats/supplier", token);

// Procurement history/reports
export const getProcurementHistory = (token, filters = {}) => {
  const queryString = new URLSearchParams(filters).toString();
  return crudFetch(queryString ? `purchase-requests/history?${queryString}` : "purchase-requests/history", token);
};

// Feedback
export const addPurchaseRequestFeedback = (token, id, feedback, rating) => 
  crudFetch(`purchase-requests/${id}/feedback`, token, "POST", { feedback, rating });

/* ============================================================
   KHALTI PAYMENTS
============================================================ */
export const initiateKhaltiPayment = (token, requestId) => crudFetch("payment/initiate", token, "POST", { requestId });
export const verifyKhaltiPayment = (token, pidx) => crudFetch("payment/verify", token, "POST", { pidx });
export const getPaymentStatus = (token, requestId) => crudFetch(`payment/status/${requestId}`, token);

/* ============================================================
   NOTIFICATIONS & ALERTS
============================================================ */
export const getNotifications = (token) => crudFetch("notifications", token);
export const markNotificationsRead = (token) => crudFetch("notifications/mark-read", token, "PUT");
export const markNotificationRead = (token, id, read = true) => crudFetch(`notifications/${id}/mark-read`, token, "PUT", { read });
export const clearAllNotifications = (token) => crudFetch("notifications/clear", token, "DELETE");

/* ============================================================
   USERS
============================================================ */
export const getUsers = (token) => crudFetch("users", token);

/* ============================================================
   AUDIT LOGS
============================================================ */
export const getAuditLogs = (token, page = 1, limit = 50) =>
  crudFetch(`audit-logs?page=${page}&limit=${limit}`, token);

/* ============================================================
   PROJECT BLUEPRINTS
============================================================ */
export const uploadBlueprint = (token, projectId, blueprintData) =>
  crudFetch(`projects/${projectId}/blueprints`, token, "POST", blueprintData);

export const updateBlueprint = (token, projectId, blueprintId, blueprintData) =>
  crudFetch(`projects/${projectId}/blueprints/${blueprintId}`, token, "PUT", blueprintData);

export const deleteBlueprint = (token, projectId, blueprintId) =>
  crudFetch(`projects/${projectId}/blueprints/${blueprintId}`, token, "DELETE");

/* ============================================================
   CONTRACTORS
============================================================ */
// Public marketplace listing (Contractor collection) — optionally filter to verified only
export const getContractors = (token, verifiedOnly = false) =>
  crudFetch(`contractors?category=contractor${verifiedOnly ? '&verified=true' : ''}`, token);

// Verified contractor *user accounts* from User collection (role=contractor, verified=true)
// Used for project form assignment dropdowns
export const getVerifiedContractorUsers = (token) =>
  crudFetch('contractors/verified-users', token);

// Verified supplier *user accounts* from User collection (role=supplier, verified=true)
// Used in the marketplace & supplier pickers
export const getVerifiedSuppliers = (token) =>
  crudFetch('contractors/verified-suppliers', token);

/* ============================================================
   CHAT
============================================================ */
export const getProjectMessages = (token, projectId) => crudFetch(`projects/${projectId}/chat`, token);
export const sendChatMessage = (token, projectId, messageData) =>
  crudFetch(`projects/${projectId}/chat`, token, "POST", messageData);