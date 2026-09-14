import api from "./apiClient.js";

export const handleResponse = async (response) => {
  const isJSON = response.headers.get("content-type")?.includes("application/json");
  const data = isJSON ? await response.json() : null;
  if (!response.ok) {
    throw new Error(data?.message || "Server returned an error");
  }
  return data;
};

export const authHeader = (token) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

export const crudFetch = async (endpoint, token, method = "GET", body = null) => {
  let result;
  switch (method) {
    case "GET":
      result = await api.get(endpoint);
      break;
    case "POST":
      result = await api.post(endpoint, body);
      break;
    case "PUT":
      result = await api.put(endpoint, body);
      break;
    case "DELETE":
      result = await api.delete(endpoint);
      break;
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
  if (!result.success) {
    throw new Error(result.message || "Server returned an error");
  }
  return result;
};

export const getDashboardStats = (token) => crudFetch("stats", token);
export const getProjects = (token) => crudFetch("projects", token);
export const getProjectById = (token, id) => crudFetch(`projects/${id}`, token);
export const createProject = (token, projectData) => crudFetch("projects", token, "POST", projectData);
export const updateProject = (token, id, projectData) => crudFetch(`projects/${id}`, token, "PUT", projectData);
export const deleteProject = (token, id) => crudFetch(`projects/${id}`, token, "DELETE");
export const inviteStakeholder = (token, projectId, email, role, userId = null) =>
  crudFetch(`projects/${projectId}/invite`, token, "POST", { email, role, ...(userId && { userId }) });
export const joinProjectByCode = (token, inviteCode) =>
  crudFetch("projects/join/project", token, "POST", { inviteCode });
export const checkInvitation = async (inviteToken) => {
  const result = await api.get(`projects/invitation/${inviteToken}`);
  return result.success ? result.data : result;
};
export const joinProjectByToken = (token, inviteToken) => crudFetch("projects/join/token", token, "POST", { inviteToken });
export const getUserInvitations = (token) => crudFetch("projects/invitations/me", token);
export const respondToInvitation = (token, invitationId, status) =>
  crudFetch(`projects/invitations/${invitationId}/respond`, token, "POST", { status });

export const getDailyLogs = (token, projectId) => crudFetch(`daily-logs/project/${projectId}`, token);
export const createDailyLog = (token, logData) => crudFetch("daily-logs", token, "POST", logData);

export const getProjectMaterials = (token, projectId) => crudFetch(`projects/${projectId}/materials`, token);
export const addMaterialToProject = (token, projectId, materialData) =>
  crudFetch(`projects/${projectId}/materials`, token, "POST", materialData);
export const updateProjectMaterial = (token, projectId, materialId, materialData) =>
  crudFetch(`projects/${projectId}/materials/${materialId}`, token, "PUT", materialData);
export const removeMaterialFromProject = (token, projectId, materialId) =>
  crudFetch(`projects/${projectId}/materials/${materialId}`, token, "DELETE");

export const getMaterials = (token) => crudFetch("materials", token);
export const getMaterialsByProject = (token, projectId) => crudFetch(`materials?projectId=${projectId}`, token);
export const createMaterial = (token, materialData) => crudFetch("materials", token, "POST", materialData);
export const updateMaterial = (token, id, materialData) => crudFetch(`materials/${id}`, token, "PUT", materialData);
export const deleteMaterial = (token, id) => crudFetch(`materials/${id}`, token, "DELETE");

export const getSuppliers = (token, verifiedOnly = false) => crudFetch(`suppliers?category=supplier${verifiedOnly ? '&verified=true' : ''}`, token);
export const createSupplier = (token, supplierData) => crudFetch("suppliers", token, "POST", supplierData);
export const updateSupplier = (token, id, supplierData) => crudFetch(`suppliers/${id}`, token, "PUT", supplierData);
export const deleteSupplier = (token, id) => crudFetch(`suppliers/${id}`, token, "DELETE");

export const getPurchaseRequests = (token, filters = {}) => {
  const queryString = new URLSearchParams(filters).toString();
  return crudFetch(queryString ? `purchase-requests?${queryString}` : "purchase-requests", token);
};
export const getPurchaseRequest = (token, id) => crudFetch(`purchase-requests/${id}`, token);
export const createPurchaseRequest = (token, requestData) => crudFetch("purchase-requests", token, "POST", requestData);
export const updatePurchaseRequest = (token, id, requestData) => crudFetch(`purchase-requests/${id}`, token, "PUT", requestData);
export const deletePurchaseRequest = (token, id) => crudFetch(`purchase-requests/${id}`, token, "DELETE");

export const acceptPurchaseRequest = (token, id, notes = "") =>
  crudFetch(`purchase-requests/${id}/accept`, token, "POST", { notes });
export const rejectPurchaseRequest = (token, id, reason = "", notes = "") =>
  crudFetch(`purchase-requests/${id}/reject`, token, "POST", { reason, notes });

export const createPaymentRequest = (token, id, notes = "") =>
  crudFetch(`purchase-requests/${id}/payment-request`, token, "POST", { notes });
export const approvePaymentRequest = (token, id, notes = "") =>
  crudFetch(`purchase-requests/${id}/payment-request/approve`, token, "POST", { notes });
export const rejectPaymentRequest = (token, id, reason = "", notes = "") =>
  crudFetch(`purchase-requests/${id}/payment-request/reject`, token, "POST", { reason, notes });

export const processCashPayment = (token, id, notes = "") =>
  crudFetch(`purchase-requests/${id}/pay/cash`, token, "POST", { notes });
export const verifyCashPayment = (token, id, notes = "") =>
  crudFetch(`purchase-requests/${id}/verify-cash`, token, "POST", { notes });

export const getSupplierDashboardStats = (token) => crudFetch("purchase-requests/stats/supplier", token);

export const getProcurementHistory = (token, filters = {}) => {
  const queryString = new URLSearchParams(filters).toString();
  return crudFetch(queryString ? `purchase-requests/history?${queryString}` : "purchase-requests/history", token);
};

export const addPurchaseRequestFeedback = (token, id, feedback, rating) =>
  crudFetch(`purchase-requests/${id}/feedback`, token, "POST", { feedback, rating });

export const initiateKhaltiPayment = (token, requestId) => crudFetch("payment/initiate", token, "POST", { requestId });
export const verifyKhaltiPayment = (token, pidx) => crudFetch("payment/verify", token, "POST", { pidx });
export const getPaymentStatus = (token, requestId) => crudFetch(`payment/status/${requestId}`, token);

export const getNotifications = (token) => crudFetch("notifications", token);
export const markNotificationsRead = (token) => crudFetch("notifications/mark-read", token, "PUT");
export const markNotificationRead = (token, id, read = true) => crudFetch(`notifications/${id}/mark-read`, token, "PUT", { read });
export const clearAllNotifications = (token) => crudFetch("notifications/clear", token, "DELETE");

export const getUsers = (token, limit = 1000) => crudFetch(`users?limit=${limit}`, token);

// Fetch engineers (users with engineer-like roles)
export const getEngineers = (token) => crudFetch("users/engineers", token);

// Fetch client users
export const getClients = (token) => crudFetch("users/clients", token);


export const getAuditLogs = (token, page = 1, limit = 50) =>
  crudFetch(`reports/audit-logs?page=${page}&limit=${limit}`, token);

export const uploadBlueprint = (token, projectId, blueprintData) =>
  crudFetch(`projects/${projectId}/blueprints`, token, "POST", blueprintData);
export const updateBlueprint = (token, projectId, blueprintId, blueprintData) =>
  crudFetch(`projects/${projectId}/blueprints/${blueprintId}`, token, "PUT", blueprintData);
export const deleteBlueprint = (token, projectId, blueprintId) =>
  crudFetch(`projects/${projectId}/blueprints/${blueprintId}`, token, "DELETE");

export const getContractors = (token, verifiedOnly = false) =>
  crudFetch(`contractors?category=contractor${verifiedOnly ? '&verified=true' : ''}`, token);
export const getVerifiedContractorUsers = (token) =>
  crudFetch('contractors/verified-users', token);
export const getVerifiedSuppliers = (token) =>
  crudFetch('contractors/verified-suppliers', token);

export const getProjectMessages = (token, projectId) => crudFetch(`projects/${projectId}/chat`, token);
export const sendChatMessage = (token, projectId, messageData) =>
  crudFetch(`projects/${projectId}/chat`, token, "POST", messageData);
