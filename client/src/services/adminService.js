import api from "./apiClient.js";

const adminFetch = async (promise) => {
  const result = await promise;
  if (!result.success) {
    throw result.message || "Request failed";
  }
  return result.data || result;
};

const cleanParams = (params) => {
  const cleaned = {};
  Object.keys(params).forEach(key => {
    if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
      cleaned[key] = params[key];
    }
  });
  return cleaned;
};

export const getProjects = (token, params = {}) =>
  adminFetch(api.get("projects", cleanParams(params)));

export const getUsers = (token, params = {}) =>
  adminFetch(api.get("admin/users", cleanParams(params)));

export const getUserById = (token, userId) =>
  adminFetch(api.get(`admin/users/${userId}`));

export const activateUser = (token, userId) =>
  adminFetch(api.put(`admin/users/${userId}/activate`, {}));

export const deactivateUser = (token, userId, reason) =>
  adminFetch(api.put(`admin/users/${userId}/deactivate`, { reason }));

export const assignRoleToUser = (token, userId, roleId) =>
  adminFetch(api.put(`admin/users/${userId}/assign-role`, { roleId }));

export const updateUserRole = (token, userId, role) =>
  adminFetch(api.put(`admin/users/${userId}/update-role`, { role }));

export const getUserStats = (token) =>
  adminFetch(api.get("admin/users/stats/overview"));

export const deleteUser = (token, userId) =>
  adminFetch(api.delete(`users/${userId}`));

export const createRole = (token, roleData) =>
  adminFetch(api.post("admin/roles", roleData));

export const getRoles = (token, params = {}) =>
  adminFetch(api.get("admin/roles", cleanParams(params)));

export const getRoleById = (token, roleId) =>
  adminFetch(api.get(`admin/roles/${roleId}`));

export const updateRole = (token, roleId, roleData) =>
  adminFetch(api.put(`admin/roles/${roleId}`, roleData));

export const deleteRole = (token, roleId) =>
  adminFetch(api.delete(`admin/roles/${roleId}`));

export const getPermissions = (token, params = {}) =>
  adminFetch(api.get("admin/permissions", cleanParams(params)));

export const createPermission = (token, permData) =>
  adminFetch(api.post("admin/permissions", permData));

export const assignPermissions = (token, roleId, permissionIds) =>
  adminFetch(api.post("admin/assign-permissions", { roleId, permissionIds }));

export const createTenant = (token, tenantData) =>
  adminFetch(api.post("admin/tenants", tenantData));

export const getTenants = (token, params = {}) =>
  adminFetch(api.get("admin/tenants", cleanParams(params)));

export const getTenantById = (token, tenantId) =>
  adminFetch(api.get(`admin/tenants/${tenantId}`));

export const updateTenant = (token, tenantId, tenantData) =>
  adminFetch(api.put(`admin/tenants/${tenantId}`, tenantData));

export const suspendTenant = (token, tenantId, reason) =>
  adminFetch(api.put(`admin/tenants/${tenantId}/suspend`, { reason }));

export const activateTenant = (token, tenantId) =>
  adminFetch(api.put(`admin/tenants/${tenantId}/activate`, {}));

export const upgradeTenantSubscription = (token, tenantId, plan, amount) =>
  adminFetch(api.put(`admin/tenants/${tenantId}/upgrade-subscription`, { plan, amount }));

export const getTenantStats = (token) =>
  adminFetch(api.get("admin/tenants/stats/overview"));

export const getSuppliersAndContractors = (token, params = {}) =>
  adminFetch(api.get("admin/vendors", cleanParams(params)));

export const getEntityById = (token, id) =>
  adminFetch(api.get(`admin/vendors/${id}`));

export const updateEntity = (token, id, data) =>
  adminFetch(api.put(`admin/vendors/${id}`, data));

export const verifyEntity = (token, id) =>
  adminFetch(api.put(`admin/vendors/${id}/verify`, {}));

export const deactivateEntity = (token, id) =>
  adminFetch(api.put(`admin/vendors/${id}/deactivate`, {}));

export const activateEntity = (token, id) =>
  adminFetch(api.put(`admin/vendors/${id}/activate`, {}));

export const deleteEntity = (token, id) =>
  adminFetch(api.delete(`admin/vendors/${id}`));

export const getVendorStats = (token) =>
  adminFetch(api.get("admin/vendors/stats/overview"));

export const getMarketplaceResources = (token) =>
  adminFetch(api.get("admin/vendors/marketplace/resources"));

export const getGroupedMarketplaceRates = (token) =>
  adminFetch(api.get("admin/vendors/marketplace/rates/grouped"));

export const getInventoryOverview = (token) =>
  adminFetch(api.get("admin/inventory/overview"));

export const getLowStockAlerts = (token, params = {}) =>
  adminFetch(api.get("admin/inventory/low-stock-alerts", cleanParams(params)));

export const getStockMovementHistory = (token, params = {}) =>
  adminFetch(api.get("admin/inventory/stock-movement", cleanParams(params)));

export const getMaterialsDistribution = (token) =>
  adminFetch(api.get("admin/inventory/distribution"));

export const getAllMaterials = (token, params = {}) =>
  adminFetch(api.get("admin/inventory/materials", cleanParams(params)));

export const createMaterial = (token, materialData) =>
  adminFetch(api.post("admin/inventory/materials", materialData));

export const updateMaterial = (token, id, materialData) =>
  adminFetch(api.put(`admin/inventory/materials/${id}`, materialData));

export const deleteMaterial = (token, id) =>
  adminFetch(api.delete(`admin/inventory/materials/${id}`));

export const getFinancialOverview = (token, params = {}) =>
  adminFetch(api.get("admin/financial/overview", cleanParams(params)));

export const getPaymentAnalytics = (token) =>
  adminFetch(api.get("admin/financial/analytics"));

export const getRevenueByCategory = (token) =>
  adminFetch(api.get("admin/financial/revenue-by-category"));

export const getSystemSettings = (token) =>
  adminFetch(api.get("admin/settings"));

export const updateSystemSettings = (token, settingsData) =>
  adminFetch(api.put("admin/settings", settingsData));

export const updateSMTPSettings = (token, smtpData) =>
  adminFetch(api.put("admin/settings/smtp", smtpData));

export const updateBrandingSettings = (token, brandingData) =>
  adminFetch(api.put("admin/settings/branding", brandingData));

export const getAuditLogs = (token, params = {}) =>
  adminFetch(api.get("admin/reports/audit-logs", cleanParams(params)));

export const getAdminNotifications = (token, params = {}) =>
  adminFetch(api.get("notifications", cleanParams(params)));

export const markNotificationRead = (token, notifId) =>
  adminFetch(api.put(`notifications/${notifId}/read`, {}));

export const archiveNotification = (token, notifId) =>
  adminFetch(api.put(`notifications/${notifId}/archive`, {}));

export const deleteNotification = (token, notifId) =>
  adminFetch(api.delete(`notifications/${notifId}`));

export const getLabourRates = (token) =>
  adminFetch(api.get("labour/rates"));

export const addLabourRate = (token, rateData) =>
  adminFetch(api.post("labour/rates", rateData));

export const getVerificationQueue = (token, role = "") =>
  adminFetch(api.get(`admin/verifications${role ? `?role=${role}` : ""}`));

export const updateVerificationStatus = (token, id, status, remarks) =>
  adminFetch(api.put(`admin/verifications/${id}`, { status, remarks }));

export const getGlobalMaterials = (token, params = {}) =>
  adminFetch(api.get("suppliers/global/materials", cleanParams(params)));

export const createCatalogItem = (token, data) =>
  adminFetch(api.post("suppliers/catalog", data));

export const updateCatalogItem = (token, id, data) =>
  adminFetch(api.put(`suppliers/catalog/${id}`, data));

export const deleteCatalogItem = (token, id) =>
  adminFetch(api.delete(`suppliers/catalog/${id}`));

export const getSupplierCatalog = (token, supplierId) =>
  adminFetch(api.get(`suppliers/${supplierId}/catalog`));
