import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Construction, ClipboardList, FileText, FileSearch,
  ArrowRight, Bell, TrendingUp, DollarSign, Activity, AlertCircle
} from "lucide-react";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";

const COLORS   = ["#f97316", "#fbbf24", "#3b82f6", "#10b981", "#ef4444"];
const fmtNPR   = (v) => new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(v || 0);
const tooltipStyle = {
  backgroundColor: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: "0.75rem",
  color: "var(--color-foreground)",
  fontSize: "0.8125rem",
  boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
};

/* ─── Shared stat card ─── */
const StatCard = ({ stat, idx, navigate }) => (
  <button
    onClick={() => navigate(stat.path)}
    className="card p-5 flex flex-col justify-between gap-4 group hover:border-primary/30 text-left relative overflow-hidden transition-all hover:shadow-lg hover:shadow-primary/5 animate-in fade-in slide-in-from-bottom-4 duration-600 fill-mode-both"
    style={{ animationDelay: `${idx * 40 + 100}ms` }}
  >
    <div className="flex items-start gap-4 relative z-10">
      <div className={`${stat.color} w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0`}>
        <span className={stat.iconColor}>{stat.icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-wider leading-none">{stat.title}</p>
        <p className="text-2xl font-black text-foreground mt-1">{stat.value}</p>
        {stat.sub && <p className="text-xs text-foreground-muted mt-0.5">{stat.sub}</p>}
      </div>
    </div>
    <div className="flex items-center justify-between text-[10px] text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity">
      <span>View Details</span>
      <ArrowRight size={13} />
    </div>
  </button>
);

/* ─── Finance row ─── */
const FinanceCard = ({ label, value, color, sub }) => (
  <div className={`p-5 rounded-2xl border ${color} hover:scale-[1.01] transition-transform duration-200`}>
    <p className="text-[10px] font-bold uppercase tracking-wider mb-2 opacity-70">{label}</p>
    <p className="text-2xl font-black">{value}</p>
    {sub && <p className="text-xs mt-1 opacity-60">{sub}</p>}
  </div>
);

/* ─── Action alert ─── */
const ActionAlert = ({ item, navigate }) => (
  <div
    onClick={() => navigate(item.link)}
    className="flex items-start gap-3 p-4 rounded-xl bg-foreground/5 border border-border hover:border-primary/30 cursor-pointer transition-colors"
  >
    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
      item.type === "warning" ? "bg-amber-500" : "bg-blue-500"
    }`} />
    <div>
      <p className="text-sm font-semibold text-foreground leading-snug">{item.message}</p>
      <span className="text-[10px] text-primary font-bold uppercase tracking-widest mt-1 block">Take Action →</span>
    </div>
  </div>
);

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
const EngineerDashboard = ({ data, user, isPM }) => {
  const navigate = useNavigate();

  const actionItems = [];
  if (data.pendingPurchaseRequests > 0)
    actionItems.push({ type: "warning", message: `${data.pendingPurchaseRequests} purchase request${data.pendingPurchaseRequests > 1 ? "s" : ""} pending your approval.`, link: "/dashboard/global-resources?tab=requests" });
  if (data.ongoingProjects > 0)
    actionItems.push({ type: "info", message: `${data.ongoingProjects} active project${data.ongoingProjects > 1 ? "s" : ""} in progress — keep daily logs updated.`, link: "/dashboard/projects" });

  const stats = [
    { title: "Active Sites",    value: data.ongoingProjects || 0,   icon: <Construction size={20} />,  color: "bg-blue-500/10",   iconColor: "text-blue-500",   path: "/dashboard/projects" },
    { title: "Total Projects",  value: data.projects || 0,          icon: <ClipboardList size={20} />, color: "bg-indigo-500/10", iconColor: "text-indigo-500", path: "/dashboard/projects" },
    { title: "Inventory Items", value: data.materials || 0,         icon: <Activity size={20} />,      color: "bg-amber-500/10",  iconColor: "text-amber-500",  path: "/dashboard/materials" },
    { title: "Procurement",     value: data.purchaseRequests || 0,  icon: <FileText size={20} />,      color: "bg-purple-500/10", iconColor: "text-purple-500", path: "/dashboard/global-resources?tab=requests" },
    { title: "Pending Actions", value: (data.pendingPurchaseRequests || 0) + (data.unreadNotifications || 0), icon: <AlertCircle size={20} />, color: "bg-rose-500/10", iconColor: "text-rose-500", path: "/dashboard/notifications" },
  ];

  const pieData = [
    { name: "Planned",     value: data.plannedProjects || 0 },
    { name: "In Progress", value: data.ongoingProjects || 0 },
    { name: "Completed",   value: data.completedProjects || 0 },
    { name: "On Hold",     value: data.onHoldProjects || 0 },
  ].filter(d => d.value > 0);

  const netBalance = Math.max(0, (data.totalAllRevenue || 0) - (data.totalAllExpenses || 0));
  const utilizationPct = data.totalAllRevenue
    ? Math.min(100, Math.round((data.totalAllExpenses / data.totalAllRevenue) * 100))
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">

      {/* ── Welcome Banner ── */}
      <div className="rounded-2xl border border-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6">
        <h1 className="text-2xl sm:text-3xl font-black text-foreground">
          Welcome back, <span className="text-primary">{user.name}</span>
        </h1>
        <p className="text-foreground-muted text-sm mt-1">
          {isPM ? "Project Management & Strategic Oversight" : "Engineering Operations & Site Compliance"}
        </p>
      </div>

      {/* ── Stats ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat, idx) => <StatCard key={idx} stat={stat} idx={idx} navigate={navigate} />)}
      </section>

      {/* ── Alerts + Finance (2-col) ── */}
      {actionItems.length > 0 && (
        <div className="card p-5 border-amber-500/20 bg-amber-500/[0.03]">
          <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
            <Bell size={15} className="text-amber-500" /> Action Required
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {actionItems.map((item, idx) => <ActionAlert key={idx} item={item} navigate={navigate} />)}
          </div>
        </div>
      )}

      {/* ── Finance Overview ── */}
      <div className="card p-5 border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-foreground flex items-center gap-2">
            <span className="w-1 h-5 bg-primary rounded-full" />
            Budget Overview
          </h2>
          <span className="text-xs text-foreground-muted">{utilizationPct}% utilized</span>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <FinanceCard
            label="Total Budget Allocated"
            value={fmtNPR(data.totalAllRevenue)}
            color="text-emerald-500 bg-emerald-500/8 border-emerald-500/20"
          />
          <FinanceCard
            label="Total Expenses"
            value={fmtNPR(data.totalAllExpenses)}
            color="text-rose-500 bg-rose-500/8 border-rose-500/20"
          />
          <FinanceCard
            label="Remaining Budget"
            value={fmtNPR(netBalance)}
            color={netBalance >= 0
              ? "text-primary bg-primary/8 border-primary/20"
              : "text-rose-500 bg-rose-500/8 border-rose-500/20"}
          />
        </div>

        {/* utilization bar */}
        <div>
          <div className="flex justify-between text-[10px] text-foreground-muted mb-1.5">
            <span>Budget Utilization</span><span>{utilizationPct}%</span>
          </div>
          <div className="h-1.5 bg-foreground/8 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${utilizationPct > 90 ? "bg-rose-500" : utilizationPct > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Charts ── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie */}
        <div className="card p-5 border-border">
          <div className="flex justify-between items-center mb-5">
            <h2 className="font-bold text-foreground">Project Status</h2>
            <span className="text-xs text-foreground-muted">
              {pieData.reduce((s, d) => s + d.value, 0)} total
            </span>
          </div>
          {pieData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-foreground-muted text-sm">No project data</div>
          ) : (
            <div style={{ width: '100%', height: 220, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%" minHeight={0}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "0.75rem" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Bar */}
        <div className="card p-5 border-border">
          <div className="flex justify-between items-center mb-5">
            <h2 className="font-bold text-foreground">Monthly Finance</h2>
            <span className="text-xs text-foreground-muted">Last 6 months</span>
          </div>
          {(!data.monthlyFinance || data.monthlyFinance.length === 0) ? (
            <div className="h-48 flex items-center justify-center text-foreground-muted text-sm">No financial data</div>
          ) : (
            <div style={{ width: '100%', height: 220, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%" minHeight={0}>
                <BarChart data={data.monthlyFinance} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--color-foreground-muted)" fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--color-foreground-muted)" fontSize={11} tickFormatter={v => `${v / 1000}k`} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={v => [fmtNPR(v), ""]}
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "var(--color-overlay)" }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "0.75rem" }} />
                  <Bar dataKey="revenue"  name="Budget"   fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={1000} animationBegin={300} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={1000} animationBegin={500} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default EngineerDashboard;
