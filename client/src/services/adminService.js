import axios from "axios";

const API_URL = "/api/admin";

const cleanParams = (params) => {
  const cleaned = {};
  Object.keys(params).forEach(key => {
    if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
      cleaned[key] = params[key];
    }
  });
  return new URLSearchParams(cleaned).toString();
};

// PROJECTS
export const getProjects = (token, params = {}) =>
  axios.get(`/api/projects?${cleanParams(params)}`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

const getAuthToken = () => localStorage.getItem("token");

const crudFetch = async (endpoint, token, method = "GET", body = null) => {
  try {
    const config = {
      method,
      url: `${API_URL}${endpoint}`,
      headers: { Authorization: `Bearer ${token}` },
    };
    if (body) config.data = body;

    const res = await axios(config);
    return res.data;
  } catch (err) {
    throw err.response?.data || err.message;
  }
};

// USERS
export const getUsers = (token, params = {}) =>
  crudFetch(`/users?${cleanParams(params)}`, token);

export const getUserById = (token, userId) =>
  crudFetch(`/users/${userId}`, token);

export const activateUser = (token, userId) =>
  crudFetch(`/users/${userId}/activate`, token, "PUT", {});

export const deactivateUser = (token, userId, reason) =>
  crudFetch(`/users/${userId}/deactivate`, token, "PUT", { reason });

export const assignRoleToUser = (token, userId, roleId) =>
  crudFetch(`/users/${userId}/assign-role`, token, "PUT", { roleId });

export const updateUserRole = (token, userId, role) =>
  crudFetch(`/users/${userId}/update-role`, token, "PUT", { role });

export const getUserStats = (token) =>
  crudFetch(`/users/stats/overview`, token);

export const deleteUser = (token, userId) =>
  axios.delete(`/api/users/${userId}`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

// ROLES & PERMISSIONS
export const createRole = (token, roleData) =>
  crudFetch(`/roles`, token, "POST", roleData);

export const getRoles = (token, params = {}) =>
  crudFetch(`/roles?${cleanParams(params)}`, token);

export const getRoleById = (token, roleId) =>
  crudFetch(`/roles/${roleId}`, token);

export const updateRole = (token, roleId, roleData) =>
  crudFetch(`/roles/${roleId}`, token, "PUT", roleData);

export const deleteRole = (token, roleId) =>
  crudFetch(`/roles/${roleId}`, token, "DELETE");

export const getPermissions = (token, params = {}) =>
  crudFetch(`/permissions?${cleanParams(params)}`, token);

export const createPermission = (token, permData) =>
  crudFetch(`/permissions`, token, "POST", permData);

export const assignPermissions = (token, roleId, permissionIds) =>
  crudFetch(`/assign-permissions`, token, "POST", { roleId, permissionIds });

// TENANTS
export const createTenant = (token, tenantData) =>
  crudFetch(`/tenants`, token, "POST", tenantData);

export const getTenants = (token, params = {}) =>
  crudFetch(`/tenants?${cleanParams(params)}`, token);

export const getTenantById = (token, tenantId) =>
  crudFetch(`/tenants/${tenantId}`, token);

export const updateTenant = (token, tenantId, tenantData) =>
  crudFetch(`/tenants/${tenantId}`, token, "PUT", tenantData);

export const suspendTenant = (token, tenantId, reason) =>
  crudFetch(`/tenants/${tenantId}/suspend`, token, "PUT", { reason });

export const activateTenant = (token, tenantId) =>
  crudFetch(`/tenants/${tenantId}/activate`, token, "PUT", {});

export const upgradeTenantSubscription = (token, tenantId, plan, amount) =>
  crudFetch(`/tenants/${tenantId}/upgrade-subscription`, token, "PUT", {
    plan,
    amount,
  });

export const getTenantStats = (token) =>
  crudFetch(`/tenants/stats/overview`, token);

// MARKETPLACE: SUPPLIERS & CONTRACTORS
export const getSuppliersAndContractors = (token, params = {}) =>
  crudFetch(`/vendors?${cleanParams(params)}`, token);

export const getEntityById = (token, id) =>
  crudFetch(`/vendors/${id}`, token);

export const updateEntity = (token, id, data) =>
  crudFetch(`/vendors/${id}`, token, "PUT", data);

export const verifyEntity = (token, id) => crudFetch(`/vendors/${id}/verify`, token, "PUT", {});
export const deactivateEntity = (token, id) => crudFetch(`/vendors/${id}/deactivate`, token, "PUT", {});
export const activateEntity = (token, id) => crudFetch(`/vendors/${id}/activate`, token, "PUT", {});
export const deleteEntity = (token, id) => crudFetch(`/vendors/${id}`, token, "DELETE");
export const getVendorStats = (token) => crudFetch("/vendors/stats/overview", token);
export const getMarketplaceResources = (token) => crudFetch("/vendors/marketplace/resources", token);
export const getGroupedMarketplaceRates = (token) => crudFetch("/vendors/marketplace/rates/grouped", token);

// INVENTORY
export const getInventoryOverview = (token) =>
  crudFetch(`/inventory/overview`, token);

export const getLowStockAlerts = (token, params = {}) =>
  crudFetch(`/inventory/low-stock-alerts?${cleanParams(params)}`, token);

export const getStockMovementHistory = (token, params = {}) =>
  crudFetch(`/inventory/stock-movement?${cleanParams(params)}`, token);

export const getMaterialsDistribution = (token) =>
  crudFetch(`/inventory/distribution`, token);

export const getAllMaterials = (token, params = {}) =>
  crudFetch(`/inventory/materials?${cleanParams(params)}`, token);

export const createMaterial = (token, materialData) =>
  crudFetch(`/inventory/materials`, token, "POST", materialData);

export const updateMaterial = (token, id, materialData) =>
  crudFetch(`/inventory/materials/${id}`, token, "PUT", materialData);

export const deleteMaterial = (token, id) =>
  crudFetch(`/inventory/materials/${id}`, token, "DELETE");

// FINANCIAL
export const getFinancialOverview = (token, params = {}) =>
  crudFetch(`/financial/overview?${cleanParams(params)}`, token);

export const getPaymentAnalytics = (token) =>
  crudFetch(`/financial/analytics`, token);

export const getRevenueByCategory = (token) =>
  crudFetch(`/financial/revenue-by-category`, token);

// SETTINGS
export const getSystemSettings = (token) =>
  crudFetch(`/settings`, token);

export const updateSystemSettings = (token, settingsData) =>
  crudFetch(`/settings`, token, "PUT", settingsData);

export const updateSMTPSettings = (token, smtpData) =>
  crudFetch(`/settings/smtp`, token, "PUT", smtpData);

export const updateBrandingSettings = (token, brandingData) =>
  crudFetch(`/settings/branding`, token, "PUT", brandingData);

// AUDIT LOGS
export const getAuditLogs = (token, params = {}) =>
  crudFetch(`/reports/audit-logs?${cleanParams(params)}`, token);

// NOTIFICATIONS (admin uses the same notifications API)
export const getAdminNotifications = (token, params = {}) =>
  axios.get(`/api/notifications?${cleanParams(params)}`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

export const markNotificationRead = (token, notifId) =>
  axios.put(`/api/notifications/${notifId}/read`, {}, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

export const archiveNotification = (token, notifId) =>
  axios.put(`/api/notifications/${notifId}/archive`, {}, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

export const deleteNotification = (token, notifId) =>
  axios.delete(`/api/notifications/${notifId}`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

// LABOUR
export const getLabourRates = (token) =>
  axios.get(`/api/labour/rates`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

export const addLabourRate = (token, rateData) =>
  axios.post(`/api/labour/rates`, rateData, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.data);

// VERIFICATIONS
export const getVerificationQueue = (token, role = "") =>
  crudFetch(`/verifications${role ? `?role=${role}` : ""}`, token);

export const updateVerificationStatus = (token, id, status, remarks) =>
  crudFetch(`/verifications/${id}`, token, "PUT", { status, remarks });

// SUPPLIER CATALOG
// Fetch admin-created global materials (suppliers use this to browse what to price)
export const getGlobalMaterials = (token, params = {}) =>
  axios.get(`/api/suppliers/global/materials?${cleanParams(params)}`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.data);

// Supplier adds their price for a global material
export const createCatalogItem = (token, data) =>
  axios.post(`/api/suppliers/catalog`, data, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.data);

// Supplier updates their existing price listing
export const updateCatalogItem = (token, id, data) =>
  axios.put(`/api/suppliers/catalog/${id}`, data, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.data);

// Supplier removes their listing
export const deleteCatalogItem = (token, id) =>
  axios.delete(`/api/suppliers/catalog/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.data);

// Fetch a supplier's own catalog entries
export const getSupplierCatalog = (token, supplierId) =>
  axios.get(`/api/suppliers/${supplierId}/catalog`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.data);

