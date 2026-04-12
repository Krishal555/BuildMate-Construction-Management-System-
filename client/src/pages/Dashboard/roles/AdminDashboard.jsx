import React from "react";
import { useNavigate } from "react-router-dom";
import { Handshake, Library, ArrowRight, Bell, ShieldCheck, Box } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Legend
} from "recharts";

const formatCurrency = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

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

  const netProfit = (data.totalAllRevenue || 0) - (data.totalAllExpenses || 0);

  return (
    <>
      <div className="mb-8 p-6 card bg-gradient-to-r from-primary/10 to-transparent border-border animate-in fade-in slide-in-from-top-6 duration-1000 fill-mode-both">
        <h1 className="text-3xl md:text-5xl font-black mb-3 text-foreground flex items-center gap-4">
          <ShieldCheck size={40} className="text-primary shadow-2xl" /> Administrator Control Center
        </h1>
        <p className="text-foreground-muted text-lg font-medium">
          Welcome, <span className="text-primary font-bold">{user.name}</span>. Manage global rates, system verification rules, and financial scopes.
        </p>
      </div>

      {/* Advanced Admin Modules Core */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map((stat, idx) => (
          <button 
            key={idx} 
            onClick={() => navigate(stat.path)} 
            className="card p-6 flex flex-col justify-between gap-6 group hover:border-primary/40 text-left relative overflow-hidden transition-all shadow hover:shadow-xl hover:shadow-primary/5 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both"
            style={{ animationDelay: `${idx * 100 + 400}ms` }}
          >
            <div className={`absolute top-0 right-0 w-32 h-32 ${stat.color} rounded-bl-full -mr-8 -mt-8 opacity-40 translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 ease-out`} />
            <div className="flex items-center gap-4 relative z-10">
              <div className={`${stat.color} w-16 h-16 rounded-2xl flex items-center justify-center border border-white/5 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-inner`}>
                <span className={`text-4xl ${stat.iconColor}`}>{stat.icon}</span>
              </div>
              <div>
                <div className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em]">{stat.title}</div>
                <div className="text-2xl font-black text-foreground mt-1">{stat.value}</div>
              </div>
            </div>
            <div className="flex justify-between items-center text-xs text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap relative z-10 bg-primary/10 py-2 px-4 rounded-xl w-fit">
              <span>Access Module</span>
              <ArrowRight size={16} className="translate-x-[-4px] group-hover:translate-x-0 transition-transform ml-2" />
            </div>
          </button>
        ))}
      </section>

      {/* Platform Financial Overview */}
      <div className="card p-6 mb-8 border-border animate-in fade-in slide-in-from-bottom-4 duration-700 delay-800 fill-mode-both">
        <h2 className="text-xl font-black mb-6 flex items-center gap-3 uppercase tracking-wider text-foreground">
          <span className="w-1.5 h-6 bg-primary rounded-full shadow-sm shadow-primary/50"></span>
          Global Financial Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-emerald-500/10 p-6 rounded-3xl border border-emerald-500/20 shadow-sm relative overflow-hidden">
            <div className="text-xs text-emerald-600 font-bold mb-2 uppercase tracking-widest relative z-10">Total Revenue Stream</div>
            <div className="text-4xl font-black text-emerald-500 relative z-10">{formatCurrency(data.totalAllRevenue || 0)}</div>
          </div>
          <div className="bg-rose-500/10 p-6 rounded-3xl border border-rose-500/20 shadow-sm relative overflow-hidden">
            <div className="text-xs text-rose-600 font-bold mb-2 uppercase tracking-widest relative z-10">Total Aggregated Expenses</div>
            <div className="text-4xl font-black text-rose-500 relative z-10">{formatCurrency(data.totalAllExpenses || 0)}</div>
          </div>
          <div className={`${netProfit >= 0 ? 'bg-primary/10 border-primary/20' : 'bg-rose-500/10 border-rose-500/20'} p-6 rounded-3xl border shadow-sm relative overflow-hidden`}>
            <div className={`text-xs ${netProfit >= 0 ? 'text-primary' : 'text-rose-600'} font-bold mb-2 uppercase tracking-widest relative z-10`}>Net Balance Target</div>
            <div className={`text-4xl font-black ${netProfit >= 0 ? 'text-primary' : 'text-rose-500'} relative z-10`}>
              {formatCurrency(netProfit)}
            </div>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-8 animate-in fade-in zoom-in-95 duration-1000 delay-[1000ms] fill-mode-both">
        <div className="card p-6 border-border shadow-md">
          <div className="flex justify-between items-center mb-8 text-left">
            <h2 className="text-lg font-black uppercase tracking-wider flex items-center gap-2"><div className="w-2 h-2 rounded bg-primary"></div> Enterprise Financial Distribution (6 Months)</h2>
          </div>
          <div style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={data.monthlyFinance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} axisLine={false} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={value => `${value / 1000}k`} axisLine={false} tickLine={false} />
                <Tooltip formatter={value => [formatCurrency(value), 'Amount']} contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '1rem', color: 'var(--color-foreground)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} cursor={{ fill: 'transparent' }} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: "20px" }} />
                <Bar dataKey="revenue" name="Total Revenue" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
                <Bar dataKey="expenses" name="Total Expenses" fill="#f87171" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </>
  );
};

export default AdminDashboard;
