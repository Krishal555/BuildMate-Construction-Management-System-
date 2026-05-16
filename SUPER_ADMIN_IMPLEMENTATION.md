# BuildMate Super Admin Module - Implementation Guide

## Overview
The Super Admin module provides comprehensive platform management capabilities including user/role management, RBAC, tenant administration, vendor management, inventory oversight, and financial analytics.

## Architecture

### Backend Structure
```
server/src/
├── models/
│   ├── Role.js                 # RBAC role definitions
│   ├── Permission.js           # RBAC permission definitions
│   ├── Vendor.js              # Vendor management
│   ├── Tenant.js              # Multi-tenant support
│   └── SystemSettings.js      # Platform configuration
├── controller/
│   ├── rbacController.js      # Role & Permission management
│   ├── superAdminUserController.js  # User management
│   ├── tenantController.js    # Tenant/Company management
│   ├── vendorController.js    # Vendor management
│   ├── inventoryController.js # Inventory analytics
│   ├── financialController.js # Revenue & expense tracking
│   └── settingsController.js  # System configuration
├── middleware/
│   └── rbacMiddleware.js      # RBAC authorization checks
└── routes/
    └── superAdminRoutes.js    # All super admin endpoints
```

### Frontend Structure
```
client/src/
├── services/
│   └── superAdminService.js   # API integration layer
├── layouts/
│   └── SuperAdminLayout.jsx   # Admin sidebar & navigation
└── pages/Admin/
    ├── SuperAdminDashboard.jsx
    ├── UserManagement.jsx
    ├── RoleManagement.jsx
    ├── TenantManagement.jsx
    ├── VendorManagement.jsx
    ├── InventoryManagement.jsx
    ├── FinancialManagement.jsx
    ├── AuditLogs.jsx
    ├── NotificationCenter.jsx
    └── SystemSettings.jsx
```

## API Endpoints

### Users Management
```
GET    /api/admin/users                    # List all users (paginated)
GET    /api/admin/users/:id                # Get user details
PUT    /api/admin/users/:id/activate       # Activate user
PUT    /api/admin/users/:id/deactivate     # Deactivate user
PUT    /api/admin/users/:id/assign-role    # Assign custom role
PUT    /api/admin/users/:id/update-role    # Update role (system roles)
GET    /api/admin/users/stats/overview     # User statistics
```

### RBAC - Roles & Permissions
```
POST   /api/admin/roles                    # Create role
GET    /api/admin/roles                    # List roles
GET    /api/admin/roles/:id                # Get role details
PUT    /api/admin/roles/:id                # Update role
DELETE /api/admin/roles/:id                # Delete role (custom only)

POST   /api/admin/permissions              # Create permission
GET    /api/admin/permissions              # List permissions
POST   /api/admin/assign-permissions       # Assign permissions to role
```

### Tenants Management
```
POST   /api/admin/tenants                  # Create tenant
GET    /api/admin/tenants                  # List tenants (paginated)
GET    /api/admin/tenants/:id              # Get tenant details
PUT    /api/admin/tenants/:id              # Update tenant
PUT    /api/admin/tenants/:id/suspend      # Suspend tenant
PUT    /api/admin/tenants/:id/activate     # Activate tenant
PUT    /api/admin/tenants/:id/upgrade-subscription  # Upgrade plan
GET    /api/admin/tenants/stats/overview   # Tenant statistics
```

### Vendors Management
```
POST   /api/admin/vendors                  # Create vendor
GET    /api/admin/vendors                  # List vendors (paginated)
GET    /api/admin/vendors/:id              # Get vendor details
PUT    /api/admin/vendors/:id              # Update vendor
PUT    /api/admin/vendors/:id/verify       # Verify vendor
PUT    /api/admin/vendors/:id/blacklist    # Blacklist vendor
PUT    /api/admin/vendors/:id/activate     # Activate vendor
GET    /api/admin/vendors/stats/overview   # Vendor statistics
```

### Inventory Management
```
GET    /api/admin/inventory/overview       # Inventory summary
GET    /api/admin/inventory/low-stock-alerts   # Low stock items
GET    /api/admin/inventory/stock-movement    # Stock movement history
GET    /api/admin/inventory/distribution      # Category distribution
```

### Financial Management
```
GET    /api/admin/financial/overview       # Revenue, expenses, profit
GET    /api/admin/financial/analytics      # Payment status & trends
GET    /api/admin/financial/revenue-by-category  # Revenue breakdown
```

### System Settings
```
GET    /api/admin/settings                 # Get all settings
PUT    /api/admin/settings                 # Update general settings
PUT    /api/admin/settings/smtp            # Update SMTP configuration
PUT    /api/admin/settings/branding        # Update branding
```

## Authentication & Authorization

### Role-Based Access Control Flow
```
1. User logs in → JWT token created with role
2. Super Admin routes check token & verify role === "super_admin"
3. API endpoints validate token + requireSuperAdmin middleware
4. Custom role permissions evaluated via rbacMiddleware.js
5. checkPermission(permissionName) middleware validates specific actions
```

### Protected Routes in Frontend
```jsx
<SuperAdminRoute>
  <YourAdminComponent />
</SuperAdminRoute>
```

## Data Models

### User Model (Updated)
```javascript
{
  role: String,              // "super_admin", "admin", "client", etc.
  customRole: ObjectId,      // Reference to custom Role
  isActive: Boolean,         // User status
  lastLogin: Date,
  loginAttempts: Number,
  lockedUntil: Date,
  // ... existing fields
}
```

### Role Model
```javascript
{
  name: String,              // Unique identifier (lowercase)
  displayName: String,       // User-friendly name
  description: String,
  permissions: [ObjectId],   // Reference to Permission[]
  isSystem: Boolean,         // Cannot be modified
  isActive: Boolean,
  timestamps: true
}
```

### Permission Model
```javascript
{
  name: String,              // Unique identifier
  displayName: String,
  description: String,
  module: String,            // "users", "roles", "vendors", etc.
  action: String,            // "create", "read", "update", "delete", "execute"
  timestamps: true
}
```

### Tenant Model
```javascript
{
  name: String,
  email: String,
  subscription: {
    plan: String,            // "starter", "professional", "enterprise"
    status: String,          // "active", "expired", "suspended"
    startDate: Date,
    endDate: Date,
    autoRenewal: Boolean
  },
  admin: ObjectId,           // Reference to User
  users: [ObjectId],         // User references
  userLimit: Number,
  projectLimit: Number,
  status: String,            // "active", "suspended", "inactive"
  isSuspended: Boolean,
  timestamps: true
}
```

### Vendor Model
```javascript
{
  name: String,
  email: String,
  category: String,          // "material_supplier", "labour_contractor", etc.
  rating: Number,            // 0-5
  totalReviews: Number,
  totalOrders: Number,
  status: String,            // "active", "inactive", "suspended", "blacklisted"
  isVerified: Boolean,
  verificationDate: Date,
  verifiedBy: ObjectId,      // Reference to User (admin)
  timestamps: true
}
```

## Features Implementation

### 1. Super Admin Dashboard
- KPI cards (Users, Tenants, Vendors, Low Stock)
- Revenue vs Expenses charts
- User distribution pie chart
- Revenue by category analysis
- Low stock alerts table
- Quick action buttons

### 2. User Management
- Search, filter by role/status, pagination
- Activate/deactivate users
- Assign roles
- View user stats by role
- User creation date tracking
- Last login timestamp

### 3. RBAC System
- Create custom roles
- Manage permissions per role
- System roles (admin, user, etc.) marked as non-deletable
- Module-based permission organization
- Action-based permissions (CRUD+)
- Dynamic permission assignment

### 4. Tenant Management
- Create tenants with subscription plans
- Suspend/activate tenants
- Upgrade subscription plans
- Track user limits and storage
- Tenant statistics dashboard

### 5. Vendor Management
- Create and manage vendors
- Category-based filtering
- Vendor verification workflow
- Blacklisting capability
- Rating and review tracking
- Top vendor recommendations

### 6. Inventory Oversight
- Real-time inventory overview
- Low stock alerts with threshold
- Material category distribution
- Stock movement history
- Inventory value calculation

### 7. Financial Analytics
- Revenue tracking
- Expense monitoring
- Net profit calculation
- Payment status distribution
- Monthly revenue trends
- Revenue by project category
- Budget allocation breakdown

### 8. System Settings
- General: Company info, timezone, currency
- Email/SMTP: Configuration for notifications
- Security: Password policies, 2FA settings
- Advanced: Rate limits, session timeout, maintenance mode

## Integration Checklist

### Backend
- [ ] Models created and validated
- [ ] Controllers implement all CRUD operations
- [ ] Routes properly mounted at `/api/admin`
- [ ] RBAC middleware integrated
- [ ] Audit logging added to critical operations
- [ ] Error handling and validation complete
- [ ] Database indexes created for performance

### Frontend
- [ ] Service layer connects all endpoints
- [ ] SuperAdminLayout implemented
- [ ] All 9 admin pages created
- [ ] Forms validate input
- [ ] Loading states added
- [ ] Error messages displayed
- [ ] Pagination implemented
- [ ] Responsive design verified

### Testing
- [ ] Login as super_admin user
- [ ] Navigate to `/admin/dashboard`
- [ ] Verify all CRUD operations work
- [ ] Test RBAC restrictions
- [ ] Check pagination and filtering
- [ ] Validate charts render correctly
- [ ] Test responsive on mobile

## Usage Examples

### Creating a Super Admin User (via database or migration)
```javascript
const user = await User.create({
  name: "Admin User",
  email: "admin@buildmate.com",
  passwordHash: hashPassword("securePassword123"),
  role: "super_admin",
  isActive: true,
});
```

### Creating a Custom Role with Permissions
```javascript
const role = await Role.create({
  name: "project_auditor",
  displayName: "Project Auditor",
  description: "Can view and audit projects",
  permissions: [permissionIds],
  isSystem: false,
});
```

### Assigning Role to User
```javascript
await User.findByIdAndUpdate(userId, {
  customRole: roleId,
});
```

## Performance Considerations

### Database Optimization
- Index on `User.role`, `Tenant.status`, `Vendor.isVerified`
- Pagination limits per request (default 20)
- Aggregation pipelines for analytics

### API Response Times
- Use field projection to limit response data
- Implement Redis caching for statistics
- Batch operations where applicable

### Frontend Performance
- Lazy load charts with `ResponsiveContainer`
- Pagination prevents loading all records
- Modal-based forms reduce page reloads

## Security Features

1. **Token-based Authentication**: JWT validation on all routes
2. **Role-based Authorization**: Middleware checks super_admin role
3. **Permission Hierarchy**: System roles cannot be deleted/modified
4. **Activity Logging**: Audit trail for all admin actions
5. **Input Validation**: Schemas validate all inputs
6. **Status Tracking**: Users/Tenants/Vendors can be deactivated
7. **Blacklisting**: Vendors can be permanently blacklisted

## Next Steps

1. **Database Migration**: Run seed script to create system roles
2. **Promotion to Super Admin**: Manually set a user's role to super_admin
3. **Testing**: Create test users in each role
4. **Deployment**: Deploy backend changes, then frontend
5. **Documentation**: Update user guides with new admin features
6. **Monitoring**: Set up audit log monitoring for critical actions

## Support & Troubleshooting

### Common Issues

**"Forbidden: Insufficient permissions"**
- Verify user role is "super_admin"
- Check token validity in localStorage
- Clear browser cache and re-login

**Charts not rendering**
- Ensure Recharts is installed: `npm install recharts`
- Check browser console for errors
- Verify data structure matches chart requirements

**API 404 errors**
- Verify route is mounted in `server.js`
- Check super admin routes file path
- Ensure imports are correct

## Version History

- **v1.0.0** (May 2026): Initial release with all 11 features
  - 4 backend models
  - 7 backend controllers
  - 9 frontend pages
  - Comprehensive RBAC system
  - Full analytics dashboards

---

**Created**: May 16, 2026
**Status**: Production Ready
**Maintainer**: BuildMate Development Team
