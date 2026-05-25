import React from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../../components/ui/PageHeader.jsx";
import Card from "../../../components/ui/Card.jsx";
import { ClipboardList, PieChart as PieChartIcon, Activity, ArrowRight, Bell } from "lucide-react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer
} from "recharts";

const COLORS = ["#f97316", "#fbbf24", "#3b82f6", "#10b981", "#ef4444"];
const fmtNPR = (v) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(v || 0);
const tooltipStyle = {
  backgroundColor: 'var(--color-card)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.75rem',
  color: 'var(--color-foreground)',
  fontSize: '0.8125rem',
  boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
};

const ClientDashboard = ({ data, user }) => {
  const navigate = useNavigate();

  const actionItems = [];
  if (data.pendingPurchaseRequests && data.pendingPurchaseRequests > 0) {
    actionItems.push({ type: "warning", message: `You have ${data.pendingPurchaseRequests} pending purchase requests that require your review or payment.`, link: "/dashboard/global-resources?tab=requests" });
  }
  if (data.ongoingProjects && data.ongoingProjects > 0) {
    actionItems.push({ type: "info", message: `You have ${data.ongoingProjects} active projects. Check the latest daily updates.`, link: "/dashboard/projects" });
  }
  if (data.paidPurchaseRequests && data.paidPurchaseRequests > 0) {
    actionItems.push({ type: "success", message: `You have ${data.paidPurchaseRequests} processed project invoices.`, link: "/dashboard/receipts" });
  }

  const stats = [
    { title: "Total Projects", value: data.projects || 0, icon: <ClipboardList size={20} />, color: "bg-blue-500/10", iconColor: "text-blue-500", path: "/dashboard/projects" },
    { title: "Active Projects", value: data.ongoingProjects || 0, icon: <Activity size={20} />, color: "bg-emerald-500/10", iconColor: "text-emerald-500", path: "/dashboard/projects" },
    { title: "Completed Projects", value: data.completedProjects || 0, icon: <Activity size={20} />, color: "bg-indigo-500/10", iconColor: "text-indigo-500", path: "/dashboard/projects" },
    { title: "Project Invoices Paid", value: data.paidPurchaseRequests || 0, icon: <PieChartIcon size={20} />, color: "bg-orange-500/10", iconColor: "text-orange-500", path: "/dashboard/receipts" },
  ];

  const projectStatusData = [
    { name: "Planned", value: data.plannedProjects || 0 },
    { name: "In Progress", value: data.ongoingProjects || 0 },
    { name: "Completed", value: data.completedProjects || 0 },
    { name: "On Hold", value: data.onHoldProjects || 0 },
  ].filter(d => d.value > 0);
  
  const netBalance = Math.max(0, (data.totalAllRevenue || 0) - (data.totalAllExpenses || 0));

  const utilizationPct = data.totalAllRevenue
    ? Math.min(100, Math.round((data.totalAllExpenses / data.totalAllRevenue) * 100))
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Welcome Banner */}
      <PageHeader
        eyebrow="Client Overview"
        title={`Welcome back, ${user.name}`}
        description="Track portfolio progress, budget utilization, and priority procurement actions."
        className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent"
      />

      {/* Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {stats.map((stat, idx) => (
          <button 
            key={idx} 
            onClick={() => navigate(stat.path)} 
            className="card p-5 flex flex-col justify-between gap-5 group hover:-translate-y-1 hover:shadow-md transition-all text-left relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-600 fill-mode-both"
            style={{ animationDelay: `${idx * 40 + 100}ms` }}
          >
            <div className="flex items-start gap-4 relative z-10">
              <div className={`${stat.color} w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0 border border-black/5 dark:border-white/5`}>
                <span className={stat.iconColor}>{React.cloneElement(stat.icon, { size: 18 })}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-foreground-muted tracking-wide truncate">{stat.title}</p>
                <p className="text-2xl font-bold text-foreground mt-0.5 tracking-tight">{stat.value}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground-muted group-hover:text-primary transition-colors mt-2">
              <span>View Details</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-1">
          {actionItems.length > 0 ? (
            <Card variant="static" className="h-full flex flex-col" accent="warning">
              <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Bell size={15} className="text-amber-500" /> Relevant Updates
              </h2>
              <div className="space-y-3 flex-1 flex flex-col justify-center">
                {actionItems.map((item, idx) => (
                  <div key={idx} onClick={() => navigate(item.link)} className="cursor-pointer flex items-start gap-4 p-4 rounded-xl bg-foreground/[0.02] border border-border hover:border-border-strong hover:bg-foreground/[0.04] transition-all shadow-sm">
                    <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${item.type === 'success' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]'}`} />
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1 leading-snug">{item.message}</p>
                      <span className="text-[11px] text-primary font-semibold flex items-center gap-1 group-hover:gap-1.5 transition-all">Dashboard <ArrowRight size={12} /></span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card variant="static" className="h-full flex flex-col items-center justify-center text-center text-foreground-muted">
              <Bell size={32} className="mb-2 opacity-50" />
              <p className="font-semibold text-sm">No new updates</p>
              <p className="text-xs">You are all caught up!</p>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <Card variant="static" className="h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground flex items-center gap-2">
                <span className="w-1 h-5 bg-primary rounded-full" />
                Finances Snapshot
              </h2>
              <span className="text-xs text-foreground-muted">{utilizationPct}% utilized</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
              <div className="bg-emerald-500/[0.03] border border-emerald-500/20 p-5 rounded-2xl shadow-sm hover:-translate-y-1 hover:shadow-md transition-all">
                <div className="text-[11px] text-emerald-600 font-semibold mb-1 tracking-wide">Total Project Budget</div>
                <div className="text-2xl font-bold text-emerald-600 tracking-tight">{fmtNPR(data.totalAllRevenue || 0)}</div>
              </div>
              <div className="bg-primary/[0.03] border border-primary/20 p-5 rounded-2xl shadow-sm hover:-translate-y-1 hover:shadow-md transition-all">
                <div className="text-[11px] text-primary font-semibold mb-1 tracking-wide">Remaining Portfolio Funds</div>
                <div className="text-2xl font-bold text-primary tracking-tight">{fmtNPR(netBalance)}</div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-bold text-foreground-muted mb-1.5 uppercase tracking-widest">
                <span>Net Portfolio Utilization</span>
                <span>{utilizationPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${utilizationPct}%` }}></div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <section>
        <Card variant="static">
          <div className="flex justify-between items-center mb-5">
            <h2 className="font-bold text-foreground">Project Progress Breakdown</h2>
            <div className="text-xs text-foreground-muted uppercase tracking-widest font-bold">
              Total: {projectStatusData.reduce((sum, item) => sum + item.value, 0)} Projects
            </div>
          </div>
          {projectStatusData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-foreground-muted text-sm">No project data</div>
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="99%" height={220}>
                <PieChart>
                  <Pie data={projectStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40}>
                    {projectStatusData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '0.75rem' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
};

export default ClientDashboard;
