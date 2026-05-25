import React from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../../components/ui/PageHeader.jsx";
import Card from "../../../components/ui/Card.jsx";
import {
  Truck,
  Package,
  Clock,
  FileText,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  AlertCircle
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Legend,
  LineChart, Line
} from "recharts";

const formatNPR = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

const ContractorDashboard = ({ data, user }) => {
  const navigate = useNavigate();

  const stats = [
    { title: "Managed Projects", value: data.projects || 0, icon: <Truck size={24} />, color: "bg-orange-500/10", iconColor: "text-orange-600", path: "/dashboard/projects" },
    { title: "Pending Orders", value: data.pendingPurchaseRequests || 0, icon: <Package size={24} />, color: "bg-amber-500/10", iconColor: "text-amber-600", path: "/dashboard/global-resources?tab=requests" },
    { title: "Completed Orders", value: data.paidPurchaseRequests || 0, icon: <CheckCircle size={24} />, color: "bg-emerald-500/10", iconColor: "text-emerald-600", path: "/dashboard/receipts" },
    { title: "Material Items", value: data.materials || 0, icon: <FileText size={24} />, color: "bg-blue-500/10", iconColor: "text-blue-600", path: "/dashboard/materials" },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      <PageHeader
        eyebrow="Contractor Operations"
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        description="Track site logistics, procurement flow, and execution health across your active projects."
        className="bg-gradient-to-br from-orange-500/10 via-transparent to-transparent"
        actions={(
          <button onClick={() => navigate('/dashboard/materials')} className="btn btn-primary px-6 py-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider shadow-lg shadow-primary/20">
            <Package size={14} /> Material Tracker
          </button>
        )}
      />

      <div className="hidden">
        <div className="relative z-10">
          <p className="text-orange-600 text-[10px] font-black uppercase tracking-[0.2em] mb-2 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-600 animate-pulse"></span>
            Contractor Node Active
          </p>
          <h1 className="text-4xl md:text-5xl font-black text-foreground tracking-tight leading-none mb-4">
            Welcome back, <span className="text-primary">{user.name.split(' ')[0]}</span>
          </h1>
          <p className="text-foreground-muted font-medium max-w-lg">
            Monitor site logistics, material procurement, and project timelines across Nepal's construction landscape.
          </p>
        </div>
        <div className="flex gap-3 relative z-10">
          <button onClick={() => navigate('/dashboard/materials')} className="btn btn-primary px-6 py-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider shadow-lg shadow-primary/20">
            <Package size={14} /> Material Tracker
          </button>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {stats.map((s, idx) => (
          <button
            key={idx}
            onClick={() => navigate(s.path)}
            className="card p-6 flex items-center gap-5 hover:-translate-y-1 hover:shadow-md transition-all group overflow-hidden relative"
          >
            <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center ${s.iconColor} shrink-0 group-hover:scale-110 transition-transform border border-black/5 dark:border-white/5`}>
              {React.cloneElement(s.icon, { size: 20 })}
            </div>
            <div className="text-left min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-foreground-muted mb-0.5 truncate">{s.title}</p>
              <p className="text-2xl font-bold text-foreground tracking-tight">{s.value}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* PROCUREMENT STATUS */}
        <div className="lg:col-span-2 space-y-8">
          <Card variant="static">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-black text-foreground flex items-center gap-2">
                  <TrendingUp className="text-primary" size={18} /> Procurement Flow
                </h3>
                <p className="text-xs text-foreground-muted mt-1 uppercase tracking-widest font-bold">Inbound materials vs Project Allocation</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-primary"></span><span className="text-[10px] font-bold text-foreground-muted uppercase">Procured</span></div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-foreground/20"></span><span className="text-[10px] font-bold text-foreground-muted uppercase">Estimate</span></div>
              </div>
            </div>
            <div className="w-full mt-4" style={{ height: 300 }}>
              <ResponsiveContainer width="99%" height={300}>
                <BarChart data={data.monthlyFinance || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--color-foreground-muted)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--color-foreground-muted)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `NPR ${v / 1000}k`} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-overlay)' }}
                    contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem', fontSize: '0.8125rem', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', color: 'var(--color-foreground)' }}
                  />
                  <Bar dataKey="expenses" fill="var(--color-primary)" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="revenue" fill="var(--color-foreground-muted)" opacity={0.2} radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card variant="static" accent="warning">
              <div className="flex items-center gap-3 mb-4">
                <AlertCircle className="text-amber-500" size={20} />
                <h4 className="font-bold text-sm">Site Alerts</h4>
              </div>
              <div className="space-y-3">
                <div className="text-xs p-3 rounded-lg bg-amber-500/5 border border-amber-500/10">
                  <p className="text-foreground font-bold">Payment Reminder</p>
                  <p className="text-foreground-muted mt-0.5">3 orders pending payment confirmation from Client.</p>
                </div>
              </div>
            </Card>
            <Card variant="static" accent="primary">
              <div className="flex items-center gap-3 mb-4">
                <Clock className="text-primary" size={20} />
                <h4 className="font-bold text-sm">Recent Activity</h4>
              </div>
              <div className="space-y-3">
                <p className="text-[10px] text-foreground-muted italic">Tracking real-time updates from site engineers and suppliers...</p>
              </div>
            </Card>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div className="space-y-6">
          <Card variant="static">
            <h3 className="text-sm font-black text-foreground uppercase tracking-widest mb-6 border-b border-border pb-4 flex items-center justify-between">
              Resource Health
              <span className="text-[10px] text-primary">Live</span>
            </h3>
            <div className="space-y-6">
              {[
                { label: 'Project Progress', val: 74, color: 'bg-primary' },
                { label: 'Material Efficiency', val: 89, color: 'bg-emerald-500' },
                { label: 'Budget Adherence', val: 92, color: 'bg-blue-500' },
              ].map(i => (
                <div key={i.label} className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-foreground-muted">{i.label}</span>
                    <span className="text-foreground">{i.val}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-foreground/5 rounded-full overflow-hidden">
                    <div className={`h-full ${i.color} rounded-full`} style={{ width: `${i.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="card bg-primary p-6 text-white relative overflow-hidden group cursor-pointer shadow-md hover:shadow-lg hover:-translate-y-1 transition-all" onClick={() => navigate('/dashboard/global-resources?tab=requests')}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
            <h3 className="text-lg font-bold leading-tight mb-2 relative z-10">Process Orders</h3>
            <p className="text-xs font-medium text-white/80 mb-4 relative z-10">Finalize pending purchase requests and coordinate with site teams.</p>
            <button className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest relative z-10 group-hover:translate-x-1 transition-transform">
              Go to Requests <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractorDashboard;
