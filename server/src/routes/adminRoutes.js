import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { requireAdmin } from "../middleware/rbacMiddleware.js";
import * as rbacController from "../controller/rbacController.js";
import * as userController from "../controller/adminUserController.js";
import * as tenantController from "../controller/tenantController.js";
import * as marketplaceController from "../controller/contractorSupplierController.js";
import * as inventoryController from "../controller/inventoryController.js";
import * as financialController from "../controller/financialController.js";
import * as settingsController from "../controller/settingsController.js";
import * as auditController from "../controller/auditLogController.js";
import * as verificationController from "../controller/verificationController.js";

const router = express.Router();

// RBAC: Roles Management
router.post("/roles", protect, requireAdmin, rbacController.createRole);
router.get("/roles", protect, requireAdmin, rbacController.getRoles);
router.get("/roles/:id", protect, requireAdmin, rbacController.getRoleById);
router.put("/roles/:id", protect, requireAdmin, rbacController.updateRole);
router.delete("/roles/:id", protect, requireAdmin, rbacController.deleteRole);

// RBAC: Permissions Management
router.post("/permissions", protect, requireAdmin, rbacController.createPermission);
router.get("/permissions", protect, requireAdmin, rbacController.getPermissions);
router.post("/assign-permissions", protect, requireAdmin, rbacController.assignPermissionsToRole);

// Users Management
router.get("/users", protect, requireAdmin, userController.getAllUsers);
router.get("/users/:id", protect, requireAdmin, userController.getUserById);
router.put("/users/:id/activate", protect, requireAdmin, userController.activateUser);
router.put("/users/:id/deactivate", protect, requireAdmin, userController.deactivateUser);
router.put("/users/:id/assign-role", protect, requireAdmin, userController.assignRoleToUser);
router.put("/users/:id/update-role", protect, requireAdmin, userController.updateUserRole);
router.get("/users/stats/overview", protect, requireAdmin, userController.getUserStats);

// Tenants/Company Management
router.post("/tenants", protect, requireAdmin, tenantController.createTenant);
router.get("/tenants", protect, requireAdmin, tenantController.getTenants);
router.get("/tenants/:id", protect, requireAdmin, tenantController.getTenantById);
router.put("/tenants/:id", protect, requireAdmin, tenantController.updateTenant);
router.put("/tenants/:id/suspend", protect, requireAdmin, tenantController.suspendTenant);
router.put("/tenants/:id/activate", protect, requireAdmin, tenantController.activateTenant);
router.put("/tenants/:id/upgrade-subscription", protect, requireAdmin, tenantController.upgradeTenantSubscription);
router.get("/tenants/stats/overview", protect, requireAdmin, tenantController.getTenantStats);

// Marketplace: Suppliers & Contractors Management
router.get("/vendors", protect, requireAdmin, marketplaceController.getSuppliersAndContractors);
router.get("/vendors/:id", protect, requireAdmin, marketplaceController.getEntityById);
router.put("/vendors/:id", protect, requireAdmin, marketplaceController.updateEntity);
router.put("/vendors/:id/verify", protect, requireAdmin, marketplaceController.verifyEntity);
router.put("/vendors/:id/deactivate", protect, requireAdmin, marketplaceController.deactivateEntity);
router.put("/vendors/:id/activate", protect, requireAdmin, marketplaceController.activateEntity);
router.delete("/vendors/:id", protect, requireAdmin, marketplaceController.deleteEntity);
router.get("/vendors/stats/overview", protect, requireAdmin, marketplaceController.getMarketplaceStats);
router.get("/vendors/marketplace/resources", protect, requireAdmin, marketplaceController.getGlobalResources);
router.get("/vendors/marketplace/rates/grouped", protect, requireAdmin, marketplaceController.getGroupedMarketplaceRates);

// Inventory Management
router.get("/inventory/overview", protect, requireAdmin, inventoryController.getInventoryOverview);
router.get("/inventory/low-stock-alerts", protect, requireAdmin, inventoryController.getLowStockAlerts);
router.get("/inventory/stock-movement", protect, requireAdmin, inventoryController.getStockMovementHistory);
router.get("/inventory/distribution", protect, requireAdmin, inventoryController.getMaterialsCategoryDistribution);
router.get("/inventory/global-materials", protect, requireAdmin, inventoryController.getGlobalMaterials);
router.get("/inventory/materials", protect, requireAdmin, inventoryController.getAllMaterials);
router.post("/inventory/materials", protect, requireAdmin, inventoryController.createMaterial);
router.put("/inventory/materials/:id", protect, requireAdmin, inventoryController.updateMaterial);
router.delete("/inventory/materials/:id", protect, requireAdmin, inventoryController.deleteMaterial);


// Financial Management
router.get("/financial/overview", protect, requireAdmin, financialController.getFinancialOverview);
router.get("/financial/analytics", protect, requireAdmin, financialController.getPaymentAnalytics);
router.get("/financial/revenue-by-category", protect, requireAdmin, financialController.getRevenueByCategory);

// System Settings
router.get("/settings", protect, requireAdmin, settingsController.getSettings);
router.put("/settings", protect, requireAdmin, settingsController.updateSettings);
router.put("/settings/smtp", protect, requireAdmin, settingsController.updateSMTPSettings);
router.put("/settings/branding", protect, requireAdmin, settingsController.updateBrandingSettings);

// Reports & Audit Logs
router.get("/reports/audit-logs", protect, requireAdmin, auditController.getAuditLogs);
router.delete("/reports/audit-logs/:id", protect, requireAdmin, auditController.deleteAuditLog);

// Verification Queue
router.get("/verifications", protect, requireAdmin, verificationController.getVerifications);
router.put("/verifications/:id", protect, requireAdmin, verificationController.updateVerificationStatus);

export default router;
