import React from "react";
import { useNavigate } from "react-router-dom";
import { Handshake, Library, ArrowRight, Bell, ShieldCheck, Box } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Legend
} from "recharts";

const fmtNPR = (v) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(v || 0);
const tooltipStyle = {
  backgroundColor: 'var(--color-card)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.75rem',
  color: 'var(--color-foreground)',
  fontSize: '0.8125rem',
  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
};

const AdminDashboard = ({ data, user }) => {
  const navigate = useNavigate();

  const actionItems = [];
  if (data.suppliers && data.suppliers > 0) {
    actionItems.push({ type: "info", message: `System registered ${data.suppliers} active suppliers forming your supply chain.`, link: "/dashboard/suppliers" });
  }

  const stats = [
    { title: "Verification Queue", value: "Pending Docs", icon: <ShieldCheck size={28} />, color: "bg-purple-500/10", iconColor: "text-purple-600", path: "/dashboard/verifications" },
    { title: "Labour Administration", value: "Rates & Schema", icon: <Box size={28} />, color: "bg-amber-500/10", iconColor: "text-amber-600", path: "/dashboard/labour" },
    { title: "System Suppliers", value: data.suppliers || 0, icon: <Handshake size={28} />, color: "bg-green-500/10", iconColor: "text-green-600", path: "/dashboard/admin-resources" },
    { title: "Platform Entities", value: "Management", icon: <Library size={28} />, color: "bg-blue-500/10", iconColor: "text-blue-600", path: "/dashboard/admin-resources" },
  ];

  const netProfit = Math.max(0, (data.totalAllRevenue || 0) - (data.totalAllExpenses || 0));

  const utilizationPct = data.totalAllRevenue
    ? Math.min(100, Math.round((data.totalAllExpenses / data.totalAllRevenue) * 100))
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="rounded-2xl border border-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6">
        <div className="flex items-center gap-3 mb-1">
          <ShieldCheck size={22} className="text-primary" />
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Admin</p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-foreground">
          Administrator Control Center
        </h1>
        <p className="text-sm text-foreground-muted mt-0.5">
          Welcome, <span className="text-primary font-semibold">{user.name}</span>. Manage platform settings, verifications, and financial oversight.
        </p>
      </div>

      {/* Admin Modules */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <button
            key={idx}
            onClick={() => navigate(stat.path)}
            className="card p-5 flex flex-col justify-between gap-4 group hover:border-primary/30 text-left relative overflow-hidden transition-all hover:shadow-lg hover:shadow-primary/5 animate-in fade-in slide-in-from-bottom-4 duration-600 fill-mode-both"
            style={{ animationDelay: `${idx * 40 + 100}ms` }}
          >
            <div className="flex items-start gap-3 relative z-10">
              <div className={`${stat.color} w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0`}>
                <span className={stat.iconColor}>{React.cloneElement(stat.icon, { size: 20 })}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-wider">{stat.title}</p>
                <p className="text-xl font-black text-foreground mt-0.5">{stat.value}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity">
              <span>Access Module</span><ArrowRight size={13} />
            </div>
          </button>
        ))}
      </section>

      {/* Financial Overview */}
      <div className="card p-5 border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-foreground flex items-center gap-2">
            <span className="w-1 h-5 bg-primary rounded-full" />
            Global Financial Overview
          </h2>
          <span className="text-xs text-foreground-muted">{utilizationPct}% budget utilized</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div className="p-4 rounded-xl border text-emerald-500 bg-emerald-500/8 border-emerald-500/20">
            <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">Total Revenue</p>
            <p className="text-xl font-black">{fmtNPR(data.totalAllRevenue)}</p>
          </div>
          <div className="p-4 rounded-xl border text-rose-500 bg-rose-500/8 border-rose-500/20">
            <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">Total Expenses</p>
            <p className="text-xl font-black">{fmtNPR(data.totalAllExpenses)}</p>
          </div>
          <div className={`p-4 rounded-xl border ${netProfit >= 0 ? 'text-primary bg-primary/8 border-primary/20' : 'text-rose-500 bg-rose-500/8 border-rose-500/20'}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">Net Balance</p>
            <p className="text-xl font-black">{fmtNPR(netProfit)}</p>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-foreground-muted mb-1.5">
            <span>Budget Utilization</span><span>{utilizationPct}%</span>
          </div>
          <div className="h-1.5 bg-foreground/8 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${utilizationPct > 90 ? 'bg-rose-500' : utilizationPct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="card p-5 border-border">
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-bold text-foreground">Platform Financial Distribution</h2>
          <span className="text-xs text-foreground-muted">Last 6 months</span>
        </div>
        {(!data.monthlyFinance || data.monthlyFinance.length === 0) ? (
          <div className="h-56 flex items-center justify-center text-foreground-muted text-sm">No financial data available</div>
        ) : (
          <div style={{ width: '100%', height: 280, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minHeight={0}>
              <BarChart data={data.monthlyFinance} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-foreground-muted)" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="var(--color-foreground-muted)" fontSize={11} tickFormatter={v => `${v / 1000}k`} axisLine={false} tickLine={false} />
                <Tooltip formatter={v => [fmtNPR(v), '']} contentStyle={tooltipStyle} cursor={{ fill: 'var(--color-overlay)' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '0.75rem' }} />
                <Bar dataKey="revenue"  name="Revenue"  fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={1000} animationBegin={400} />
                <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={1000} animationBegin={600} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
