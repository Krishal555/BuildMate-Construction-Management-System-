import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Users, TrendingUp, AlertTriangle, Package, DollarSign,
  Building2, ShoppingCart, Settings, Shield, BarChart3,
  ArrowRight, Activity, Hammer, CheckSquare, FileText,
} from "lucide-react";
import * as adminService from "../../services/adminService.js";

const formatNPR = (val) => `NPR ${Number(val || 0).toLocaleString("en-NP")}`;

const ROLE_COLORS = ["#f97316", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const { addToast } = useToast();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ users: 0, tenants: 0, vendors: 0, lowStockItems: 0, revenue: 0, expenses: 0 });
  const [usersByRole, setUsersByRole] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [revenueByCategory, setRevenueByCategory] = useState([]);
  const [roleBreakdown, setRoleBreakdown] = useState({ suppliers: 0, engineers: 0, contractors: 0, managers: 0 });
  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [userStats, tenantStats, vendorStats, inventoryData, financialData, alerts, revCat, logsData] = await Promise.all([
        adminService.getUserStats(token),
        adminService.getTenantStats(token),
        adminService.getVendorStats(token),
        adminService.getInventoryOverview(token),
        adminService.getFinancialOverview(token),
        adminService.getLowStockAlerts(token, { limit: 5 }),
        adminService.getRevenueByCategory(token),
        adminService.getAuditLogs(token, { limit: 1 }),
      ]);
      const breakdown = userStats.stats?.usersByRole?.reduce((acc, r) => {
        if (r._id === 'supplier') acc.suppliers = r.count;
        if (r._id === 'engineer') acc.engineers = r.count;
        if (r._id === 'contractor') acc.contractors = r.count;
        if (r._id === 'project_manager') acc.managers = r.count;
        return acc;
      }, { suppliers: 0, engineers: 0, contractors: 0, managers: 0 });
      
      setRoleBreakdown(breakdown);
      setUsersByRole(userStats.stats?.usersByRole || []);
      setStats({
        users: userStats.stats?.totalUsers || 0,
        tenants: tenantStats.stats?.totalTenants || 0,
        vendors: vendorStats.stats?.totalVendors || 0,
        lowStockItems: inventoryData.inventory?.lowStockMaterials?.length || 0,
        revenue: financialData.financial?.revenue || 0,
        expenses: financialData.financial?.expenses || 0,
        totalLogs: logsData.pagination?.total || 0,
      });
      setLowStockAlerts(alerts.alerts || []);
      setRevenueByCategory(revCat.revenueByCategory?.slice(0, 6) || []);
    } catch (err) {
      addToast("Failed to load dashboard data", "error");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const kpis = [
    { icon: Users, label: "Total Users", value: stats.users, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    { icon: Building2, label: "Suppliers", value: roleBreakdown.suppliers, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    { icon: Hammer, label: "Engineers", value: roleBreakdown.engineers, color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
    { icon: ShoppingCart, label: "Vendors", value: stats.vendors, color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { icon: AlertTriangle, label: "Low Stock", value: stats.lowStockItems, color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
    { icon: TrendingUp, label: "Revenue", value: formatNPR(stats.revenue), color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    { icon: DollarSign, label: "Expenses", value: formatNPR(stats.expenses), color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
    { icon: Activity, label: "Net Profit", value: formatNPR(stats.revenue - stats.expenses), color: stats.revenue - stats.expenses >= 0 ? "text-emerald-400" : "text-rose-400", bg: "bg-foreground/5", border: "border-border" },
    { icon: FileText, label: "Audit Logs", value: stats.totalLogs, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  ];

  const quickActions = [
    { label: "Manage Users", path: "/admin/users", icon: Users },
    { label: "Manage Tenants", path: "/admin/tenants", icon: Building2 },
    { label: "Manage Vendors", path: "/admin/vendors", icon: ShoppingCart },
    { label: "Inventory", path: "/admin/inventory", icon: Package },
    { label: "Labour", path: "/admin/labour", icon: Hammer },
    { label: "Verifications", path: "/admin/verifications", icon: CheckSquare },
    { label: "Financial", path: "/admin/financial", icon: TrendingUp },
    { label: "Audit Logs", path: "/admin/audit-logs", icon: FileText },
    { label: "Roles & RBAC", path: "/admin/roles", icon: Shield },
    { label: "Settings", path: "/admin/settings", icon: Settings },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-fade-in">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-3 bg-foreground/10 rounded w-2/3 mb-3" />
              <div className="h-7 bg-foreground/10 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5">
            <Shield size={12} /> Admin Control Center
          </p>
          <h1 className="text-3xl font-black text-foreground">Dashboard</h1>
          <p className="text-foreground-muted mt-1 text-sm">Welcome back, <span className="text-foreground font-semibold">{user?.name}</span> — full system access active</p>
        </div>
        <button
          onClick={() => navigate("/admin/settings")}
          className="btn btn-secondary flex items-center gap-2"
        >
          <Settings size={15} /> Settings
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`card p-5 border ${k.border} hover:-translate-y-0.5 hover:shadow-modal transition-all`}>
              <div className="flex items-center justify-between mb-3">
                <p className="data-label">{k.label}</p>
                <div className={`w-8 h-8 rounded-xl ${k.bg} border ${k.border} flex items-center justify-center`}>
                  <Icon size={14} className={k.color} />
                </div>
              </div>
              <p className={`text-2xl font-black ${k.color}`}>{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Users by Role Pie */}
        <div className="card p-6">
          <p className="data-label mb-4 flex items-center gap-1.5"><Users size={11} /> Users by Role</p>
          {usersByRole.length > 0 ? (
            <div style={{ width: "100%", height: "220px", minHeight: "220px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={usersByRole} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label={({ _id, count }) => `${_id}: ${count}`}>
                    {usersByRole.map((_, i) => <Cell key={i} fill={ROLE_COLORS[i % ROLE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem", color: "var(--color-foreground)", fontSize: "0.8125rem" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-foreground-muted text-sm">No user data</div>
          )}
        </div>

        {/* Revenue by Category */}
        <div className="card p-6">
          <p className="data-label mb-4 flex items-center gap-1.5"><TrendingUp size={11} /> Revenue by Project Category</p>
          {revenueByCategory.length > 0 ? (
            <div style={{ width: "100%", height: "220px", minHeight: "220px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="_id" tick={{ fill: "var(--color-foreground-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "var(--color-foreground-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem", color: "var(--color-foreground)", fontSize: "0.8125rem" }} />
                  <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-foreground-muted text-sm">No revenue data</div>
          )}
        </div>
      </div>

      {/* Low Stock + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Low Stock Alerts */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="data-label flex items-center gap-1.5"><AlertTriangle size={11} /> Low Stock Alerts</p>
            <button onClick={() => navigate("/admin/inventory")} className="text-primary text-xs font-bold flex items-center gap-1 hover:gap-2 transition-all">
              View All <ArrowRight size={11} />
            </button>
          </div>
          {lowStockAlerts.length > 0 ? (
            <div className="space-y-2">
              {lowStockAlerts.map((item) => (
                <div key={item._id} className="flex items-center justify-between p-3 rounded-xl bg-rose-500/5 border border-rose-500/15">
                  <div>
                    <p className="text-foreground font-semibold text-sm">{item.name}</p>
                    <p className="text-foreground-muted text-xs">{item.unit} · {item.category}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-black uppercase tracking-wide">
                    Low Stock
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-foreground-muted text-sm">
              ✓ All materials adequately stocked
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card p-6">
          <p className="data-label mb-4 flex items-center gap-1.5"><BarChart3 size={11} /> Quick Actions</p>
          <div className="grid grid-cols-2 gap-2.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.path}
                  onClick={() => navigate(action.path)}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-foreground/[0.03] border border-border hover:bg-primary/5 hover:border-primary/20 hover:-translate-y-0.5 transition-all text-left group"
                >
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon size={13} className="text-primary" />
                  </div>
                  <span className="text-xs font-semibold text-foreground truncate">{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
