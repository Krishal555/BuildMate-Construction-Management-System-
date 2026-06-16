import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { TrendingUp, DollarSign, BarChart3 } from "lucide-react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import * as adminService from "../../services/adminService.js";

const formatNPR = (val) => `NPR ${Number(val || 0).toLocaleString("en-NP")}`;


const COLORS = ["#f97316", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];

const FinancialManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [financial, setFinancial] = useState(null);
  const [analytics, setAnalytics] = useState([]);
  const [revenueByCategory, setRevenueByCategory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [fin, analytic, revCat] = await Promise.all([
        adminService.getFinancialOverview(token),
        adminService.getPaymentAnalytics(token),
        adminService.getRevenueByCategory(token),
      ]);
      setFinancial(fin.financial || {});
      setAnalytics(analytic.analytics || []);
      setRevenueByCategory(revCat.revenueByCategory || []);
    } catch { addToast("Failed to load financial data", "error"); }
    finally { setLoading(false); }
  };

  const kpis = financial ? [
    { label: "Total Revenue", value: formatNPR(financial.revenue || 0), color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20", icon: TrendingUp },
    { label: "Total Expenses", value: formatNPR(financial.expenses || 0), color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20", icon: DollarSign },
    { label: "Net Profit", value: formatNPR((financial.revenue || 0) - (financial.expenses || 0)), color: (financial.revenue || 0) >= (financial.expenses || 0) ? "text-emerald-400" : "text-rose-400", bg: "bg-foreground/5", border: "border-border", icon: BarChart3 },
    { label: "Total Transactions", value: financial.transactions || 0, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", icon: BarChart3 },
  ] : [];

  if (loading) return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="card p-5 animate-pulse"><div className="h-3 bg-foreground/10 rounded w-2/3 mb-3" /><div className="h-7 bg-foreground/10 rounded w-1/2" /></div>)}
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div>
        <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><TrendingUp size={12} /> Financial Management</p>
        <h1 className="text-3xl font-black text-foreground">Financial Overview</h1>
        <p className="text-foreground-muted mt-1 text-sm">Platform-wide revenue, expenses, and financial analytics</p>
      </div>

      {/* Financial Summary Row (Cardless high-density) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-6 border border-border/60 rounded-2xl bg-card">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`flex flex-col gap-1 ${idx > 0 ? "md:border-l md:border-border/60 md:pl-6" : ""}`}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">{k.label}</p>
                <Icon size={12} className={`${k.color} opacity-80`} />
              </div>
              <p className={`text-xl font-black font-mono leading-none mt-1 ${k.color}`}>{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Analytics */}
        <div className="card p-6">
          <p className="data-label mb-4 flex items-center gap-1.5"><BarChart3 size={11} /> Payment Trends</p>
          {analytics.length > 0 ? (
            <ResponsiveContainer width="99%" height={220}>
              <LineChart data={analytics}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "var(--color-foreground-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--color-foreground-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem", color: "var(--color-foreground)", fontSize: "0.8125rem" }} />
                <Line type="monotone" dataKey="revenue" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-48 text-foreground-muted text-sm">No data</div>}
        </div>

        {/* Revenue by Category */}
        <div className="card p-6">
          <p className="data-label mb-4 flex items-center gap-1.5"><TrendingUp size={11} /> Revenue by Category</p>
          {revenueByCategory.length > 0 ? (
            <ResponsiveContainer width="99%" height={220}>
              <PieChart>
                <Pie data={revenueByCategory} dataKey="revenue" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label={({ _id }) => _id}>
                  {revenueByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem", color: "var(--color-foreground)", fontSize: "0.8125rem" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="flex items-center justify-center h-48 text-foreground-muted text-sm">No data</div>}
        </div>
      </div>
    </div>
  );
};

export default FinancialManagement;
