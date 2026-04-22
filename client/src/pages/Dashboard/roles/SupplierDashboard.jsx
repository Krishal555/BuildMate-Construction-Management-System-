import React from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Receipt, Box, ArrowRight, Bell } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Legend
} from "recharts";

const formatCurrency = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

const SupplierDashboard = ({ data, user }) => {
  const navigate = useNavigate();

  const actionItems = [];
  if (data.pendingPurchaseRequests && data.pendingPurchaseRequests > 0) {
    actionItems.push({ type: "warning", message: `You have ${data.pendingPurchaseRequests} new order requests waiting for processing.`, link: "/dashboard/global-resources?tab=requests" });
  }

  const stats = [
    { title: "Total Order Requests", value: data.purchaseRequests || 0, icon: <FileText size={28} />, color: "bg-blue-500/10", iconColor: "text-blue-600", path: "/dashboard/global-resources?tab=requests" },
    { title: "Pending Orders", value: data.pendingPurchaseRequests || 0, icon: <FileText size={28} />, color: "bg-amber-500/10", iconColor: "text-amber-600", path: "/dashboard/global-resources?tab=requests" },
    { title: "Completed Payments", value: data.paidPurchaseRequests || 0, icon: <Receipt size={28} />, color: "bg-emerald-500/10", iconColor: "text-emerald-600", path: "/dashboard/receipts" },
    { title: "Global Resources", value: "Explore", icon: <Box size={28} />, color: "bg-orange-500/10", iconColor: "text-orange-600", path: "/dashboard/global-resources" },
  ];

  return (
    <>
      <div className="mb-8 p-6 card bg-gradient-to-r from-primary/10 to-transparent border-border animate-in fade-in slide-in-from-top-6 duration-1000 fill-mode-both">
        <h1 className="text-3xl md:text-5xl font-black mb-3 text-foreground tracking-tight">
          Welcome back, <span className="text-primary">{user.name}</span>
        </h1>
        <p className="text-foreground-muted text-lg font-medium">
          Supplier Business Overview
        </p>
      </div>

      {/* Stats Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, idx) => (
          <button 
            key={idx} 
            onClick={() => navigate(stat.path)} 
            className="card p-5 flex flex-col justify-between gap-5 group hover:border-primary/30 text-left relative overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both"
            style={{ animationDelay: `${idx * 100 + 200}ms` }}
          >
            <div className={`absolute top-0 right-0 w-24 h-24 ${stat.color} rounded-bl-full -mr-4 -mt-4 opacity-50 translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-500 ease-out`} />
            <div className="flex items-center gap-4 relative z-10">
              <div className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <span className={`text-3xl ${stat.iconColor}`}>{stat.icon}</span>
              </div>
              <div>
                <div className="text-xs font-bold text-foreground-muted uppercase tracking-widest">{stat.title}</div>
                <div className="text-2xl font-black text-foreground">{stat.value}</div>
              </div>
            </div>
            <div className="flex justify-between items-center text-xs text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap relative z-10">
              <span>View Details</span>
              <ArrowRight size={16} className="translate-x-[-4px] group-hover:translate-x-0 transition-transform" />
            </div>
          </button>
        ))}
      </section>

      {/* Abstract Action/Alerts Section */}
      {actionItems.length > 0 && (
        <div className="card p-6 mb-8 border-border bg-gradient-to-br from-background to-primary/5 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-500 fill-mode-both">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Bell size={20} className="text-primary" />
            Action Required & Updates
          </h2>
          <div className="grid grid-cols-1 gap-4">
            {actionItems.map((item, idx) => (
              <div key={idx} onClick={() => navigate(item.link)} className="cursor-pointer flex items-start gap-4 p-4 rounded-xl bg-foreground/5 border border-border hover:border-primary/30 transition-colors">
                <div className={`w-2 h-2 mt-2 rounded-full shrink-0 ${item.type === 'warning' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]' : 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]'}`} />
                <div>
                  <p className="text-sm font-semibold text-foreground mb-1">{item.message}</p>
                  <span className="text-[10px] text-primary font-black uppercase tracking-widest">Process Order &rarr;</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Financial Overview */}
      <div className="card p-6 mb-8 border-border animate-in fade-in slide-in-from-left-6 duration-700 delay-700 fill-mode-both">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <span className="w-2 h-6 bg-primary rounded-full"></span>
          Revenue Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-emerald-500/10 p-5 rounded-2xl border border-emerald-500/20 shadow-sm">
            <div className="text-sm text-emerald-600 font-bold mb-1 uppercase tracking-wider">Total Sales Revenue</div>
            <div className="text-3xl font-black text-emerald-500">{formatCurrency(data.totalAllRevenue || 0)}</div>
          </div>
          <div className="bg-primary/10 p-5 rounded-2xl border border-primary/20 shadow-sm">
            <div className="text-sm text-primary font-bold mb-1 uppercase tracking-wider">Total Orders Processed</div>
            <div className="text-3xl font-black text-primary">{data.purchaseRequests || 0}</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-8 animate-in fade-in zoom-in-95 duration-1000 delay-[900ms] fill-mode-both">
        <div className="card p-6">
          <div className="flex justify-between items-center mb-4 text-left">
            <h2 className="text-lg font-bold">Monthly Sales Performance</h2>
            <div className="text-sm text-foreground-muted font-bold uppercase tracking-widest">Last 6 months</div>
          </div>
          <div style={{ width: '100%', height: 320, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%" minHeight={0}>
              <BarChart data={data.monthlyFinance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-foreground-muted)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-foreground-muted)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={value => `${value / 1000}k`} />
                <Tooltip formatter={value => [formatCurrency(value), 'Revenue']} cursor={{fill: 'var(--color-overlay)'}} contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.75rem', color: 'var(--color-foreground)', fontSize: '0.8125rem', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="revenue" name="Sales Revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </>
  );
};

export default SupplierDashboard;
