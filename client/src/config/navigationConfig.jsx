import React from "react";
import {
  Home,
  FolderOpen,
  Bell,
  Users,
  Store,
  ShieldCheck,
  Receipt,
  Wrench,
  Settings,
  Calculator,
  ClipboardList,
  TrendingUp,
  BarChart3,
  Building2,
  ShoppingCart,
  Package,
  Hammer,
  FileText,
  CheckSquare,
  Shield
} from "lucide-react";

// Centralized Lucide icon mapping to represent clear, real-world actions
export const navIcons = {
  Dashboard: <Home size={17} />,
  Projects: <FolderOpen size={17} />,
  Notifications: <Bell size={17} />,
  Suppliers: <Users size={17} />,
  Marketplace: <Store size={17} />,
  Verifications: <ShieldCheck size={17} />,
  Receipts: <Receipt size={17} />,
  Resources: <Wrench size={17} />,
  Settings: <Settings size={17} />,
  CostEstimator: <Calculator size={17} />,
  MyOrders: <ClipboardList size={17} />,
  MarketRates: <TrendingUp size={17} />,
  AdminDashboard: <BarChart3 size={17} />,
  Tenants: <Building2 size={17} />,
  Vendors: <ShoppingCart size={17} />,
  Inventory: <Package size={17} />,
  Labour: <Hammer size={17} />,
  AuditLogs: <FileText size={17} />,
  CheckSquare: <CheckSquare size={17} />,
  RBAC: <Shield size={17} />
};

/**
 * Dynamic getter for regular user layout (Dashboard layout).
 * Groups navigation links into semantic, understandable SaaS workflows by role.
 */
export const getDashboardNavigation = (user) => {
  const role = user?.activeMode || user?.role;
  const isClient = role === "client";
  const isSupplier = role === "supplier";
  const isOperator = role === "engineer" || role === "contractor" || role === "admin";

  return [
    {
      groupName: "Overview",
      items: [
        { name: "Home Dashboard", to: "/dashboard", icon: navIcons.Dashboard },
        { name: "My Projects", to: "/dashboard/projects", icon: navIcons.Projects },
        { name: "Inbox Alerts", to: "/dashboard/notifications", icon: navIcons.Notifications, hasBadge: "totalUnread" }
      ]
    },
    
    {
      groupName: "Procurement & Billing",
      items: [
        ...(isClient || isOperator || isSupplier ? [{ name: "Suppliers & Teams", to: "/dashboard/suppliers", icon: navIcons.Suppliers }] : []),
        // Supplier-only Material Catalog Management
        ...(isSupplier ? [{ name: "My Material Shop", to: "/dashboard/supplier-marketplace", icon: navIcons.Marketplace, badge: "NEW" }] : []),
        ...(isSupplier ? [{ name: "My Orders", to: "/dashboard/supplier/orders", icon: navIcons.MyOrders }] : []),
        {
          name: role === "admin" ? "Resource Catalog" : "Global Materials",
          to: role === "admin" ? "/dashboard/admin-resources" : "/dashboard/global-resources",
          icon: navIcons.Resources
        },
        { name: "Billing Receipts", to: "/dashboard/receipts", icon: navIcons.Receipts }
      ]
    },
    {
      groupName: "Tools & Orders",
      items: [
        ...(isOperator ? [{ name: "Budget Estimator", to: "/dashboard/estimator", icon: navIcons.CostEstimator, badge: "AI" }] : []),
        ...(isClient || isOperator ? [{ name: "My Orders", to: "/dashboard/global-resources?tab=requests", icon: navIcons.MyOrders }] : []),
        { name: "Market Rates", to: "/dashboard/rates", icon: navIcons.MarketRates }
      ]
    },
    // Admin-specific operations inside the general layout
    ...(role === "admin" ? [{
      groupName: "Approval Center",
      items: [
        { name: "Labor Management", to: "/dashboard/labour", icon: navIcons.Labour },
        { name: "Verification Queue", to: "/dashboard/verifications", icon: navIcons.Verifications }
      ]
    }] : []),
    {
      groupName: "Preferences",
      items: [
        { name: "Settings", to: "/dashboard/settings", icon: navIcons.Settings }
      ]
    }
  ];
};

/**
 * Getter for administrative control center (AdminLayout).
 * Groups admin operations into high-level organizational workflows.
 */
export const getAdminNavigation = () => {
  return [
    {
      groupName: "System Diagnostics",
      items: [
        { name: "Admin Dashboard", to: "/admin/dashboard", icon: navIcons.AdminDashboard },
        { name: "Activity Logs", to: "/admin/audit-logs", icon: navIcons.AuditLogs },
        { name: "System Alerts", to: "/admin/notifications", icon: navIcons.Notifications },
      ]
    },
    {
      groupName: "Users & Security",
      items: [
        { name: "Manage Users", to: "/admin/users", icon: navIcons.Suppliers },
        { name: "Permissions & Roles", to: "/admin/roles", icon: navIcons.RBAC },
        { name: "Manage Tenants", to: "/admin/tenants", icon: navIcons.Tenants },
      ]
    },
    {
      groupName: "Operations Oversight",
      items: [
        { name: "Vendors & Suppliers", to: "/admin/vendors", icon: navIcons.Vendors },
        { name: "Labor Oversight", to: "/admin/labour", icon: navIcons.Labour },
        { name: "Verification Queue", to: "/admin/verifications", icon: navIcons.CheckSquare },
        { name: "Global Inventory", to: "/admin/inventory", icon: navIcons.Inventory },
        { name: "Finance & Accounts", to: "/admin/financial", icon: navIcons.MarketRates },
      ]
    },
    {
      groupName: "Preferences",
      items: [
        { name: "Settings", to: "/admin/settings", icon: navIcons.Settings }
      ]
    }
  ];
};
