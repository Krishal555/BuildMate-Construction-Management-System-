import React, { useEffect, useState, useContext } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import DashboardSidebar from "../../components/sidebar/DashboardSidebar.jsx";
import AdminSidebar from "../../components/sidebar/AdminSidebar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getDashboardStats } from "../../services/dashboardService.js";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";
import Footer from "../../components/ui/footer/footer.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import { FaFileInvoice, FaDownload } from "react-icons/fa";
import { AuthContext } from "../../context/AuthContext.jsx";
import {
  ClipboardList,
  Construction,
  Handshake,
  FileText,
  Library
} from "lucide-react";

const COLORS = ["#f97316", "#fbbf24", "#3b82f6", "#10b981", "#ef4444"];

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, setUser } = useContext(AuthContext);
  const [stats, setStats] = useState([]);
  const [chartData, setChartData] = useState({ projectStatus: [], monthlyFinance: [] });
  const [financialStats, setFinancialStats] = useState({ revenue: 0, expenses: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  // Load user
  useEffect(() => {
    if (user === null) navigate("/login", { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!user || location.pathname !== "/dashboard") return;

    const fetchStats = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const data = await getDashboardStats(token);

        setStats([
          { title: "Total Projects", value: data.projects || 0, icon: <ClipboardList size={28} />, color: "bg-blue-500/10", iconColor: "text-blue-600", path: "/dashboard/projects" },
          { title: "Materials", value: data.materials || 0, icon: <Construction size={28} />, color: "bg-yellow-500/10", iconColor: "text-yellow-600", path: "/dashboard/materials" },
          { title: "Suppliers", value: data.suppliers || 0, icon: <Handshake size={28} />, color: "bg-green-500/10", iconColor: "text-green-600", path: "/dashboard/suppliers" },
          {
            title: "Purchase Requests",
            value: data.purchaseRequests || 0,
            icon: <FileText size={28} />,
            color: "bg-purple-500/10",
            iconColor: "text-purple-600",
            path: (user?.role === "supplier" || user?.role === "admin") ? "/dashboard/requests" : "/dashboard/global-resources?tab=requests"
          },
          { title: "Resources", value: "View All", icon: <Library size={28} />, color: "bg-orange-500/10", iconColor: "text-orange-600", path: user?.role === "admin" ? "/dashboard/admin-resources" : "/dashboard/global-resources" },
        ]);

        setChartData({
          projectStatus: [
            { name: "Planned", value: data.plannedProjects || 0 },
            { name: "In Progress", value: data.ongoingProjects || 0 },
            { name: "Completed", value: data.completedProjects || 0 },
            { name: "On Hold", value: data.onHoldProjects || 0 },
          ],
          monthlyFinance: data.monthlyFinance || [],
        });

        setFinancialStats({
          revenue: data.totalAllRevenue || 0,
          expenses: data.totalAllExpenses || 0
        });
      } catch (err) {
        setError(err.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, location.pathname]);

  const formatCurrency = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

  const totalRevenue = financialStats.revenue;
  const totalExpenses = financialStats.expenses;
  const netProfit = totalRevenue - totalExpenses;

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return null;

  const Sidebar = user.role === "admin" ? AdminSidebar : DashboardSidebar;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar user={user} setUser={setUser} onExpandChange={setSidebarExpanded} />
      <main
        className="flex-1 min-h-screen flex flex-col"
        style={{
          marginLeft: sidebarExpanded ? 240 : 64,
          transition: `margin-left 0.45s cubic-bezier(0.22, 1, 0.36, 1)`,
          willChange: "margin-left",
        }}
      >
        <div className="flex-1 px-4 sm:px-6 md:px-8 py-8 w-full">

          {location.pathname === "/dashboard" && (
            <>
              {/* Header */}
              <div className="mb-8 p-6 card bg-gradient-to-r from-primary/10 to-transparent border-border">
                <h1 className="text-3xl md:text-5xl font-black mb-3 animate-fade-in text-foreground">
                  Welcome back, <span className="text-primary">{user.name}</span>
                </h1>
                <p className="text-foreground-muted animate-fade-in text-lg font-medium">
                  Here's what's happening with your projects today.
                </p>
              </div>

              {loading && <Loading message="Loading dashboard..." />}
              {error && <ErrorNotification message={error} onClose={() => setError("")} />}

              {!loading && !error && (
                <>
                  {/* Stats Cards */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
                    {stats.map((stat, idx) => (
                      <button key={idx} onClick={() => navigate(stat.path)} className="card p-5 flex flex-col justify-between gap-5 group hover:border-primary/30">
                        <div className="flex items-center gap-4">
                          <div className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                            <span className={`text-3xl ${stat.iconColor}`}>{stat.icon}</span>
                          </div>
                          <div className="text-left">
                            <div className="text-xs font-bold text-foreground-muted uppercase tracking-widest">{stat.title}</div>
                            <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                          </div>
                        </div>
                        <div className="flex justify-between items-center text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                          <span>View Details</span>
                          <svg className="w-4 h-4 translate-x-[-4px] group-hover:translate-x-0 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </button>
                    ))}
                  </section>

                  {/* Financial Overview */}
                  <div className="card p-6 mb-8 border-border">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                      <span className="w-2 h-6 bg-primary rounded-full"></span>
                      Financial Overview
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-emerald-500/10 p-5 rounded-2xl border border-emerald-500/20 shadow-sm shadow-emerald-500/5">
                        <div className="text-sm text-emerald-600 font-bold mb-1 uppercase tracking-wider">Total Revenue</div>
                        <div className="text-3xl font-black text-emerald-500">{formatCurrency(totalRevenue)}</div>
                      </div>
                      <div className="bg-rose-500/10 p-5 rounded-2xl border border-rose-500/20 shadow-sm shadow-rose-500/5">
                        <div className="text-sm text-rose-600 font-bold mb-1 uppercase tracking-wider">Total Expenses</div>
                        <div className="text-3xl font-black text-rose-500">{formatCurrency(totalExpenses)}</div>
                      </div>
                      <div className={`${netProfit >= 0 ? 'bg-primary/10 border-primary/20 shadow-primary/5' : 'bg-rose-500/10 border-rose-500/20 shadow-rose-500/5'} p-5 rounded-2xl border shadow-sm`}>
                        <div className={`text-sm ${netProfit >= 0 ? 'text-primary' : 'text-rose-600'} font-bold mb-1 uppercase tracking-wider`}>Net Profit</div>
                        <div className={`text-3xl font-black ${netProfit >= 0 ? 'text-primary' : 'text-rose-500'}`}>
                          {formatCurrency(netProfit)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Charts */}
                  <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="card p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold">Project Status Distribution</h2>
                        <div className="text-sm text-foreground-muted font-bold uppercase tracking-widest">
                          Total: {chartData.projectStatus.reduce((sum, item) => sum + item.value, 0)} Projects
                        </div>
                      </div>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={chartData.projectStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                              {chartData.projectStatus.map((_, index) => (
                                <Cell key={index} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.5rem', color: 'var(--color-foreground)' }} itemStyle={{ color: 'var(--color-foreground)' }} formatter={value => [`${value} Projects`, 'Count']} />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="card p-4">
                      <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-bold">Monthly Financial Performance</h2>
                        <div className="text-sm text-foreground-muted font-bold uppercase tracking-widest">Last 6 months</div>
                      </div>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData.monthlyFinance}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                            <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                            <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={value => `${value / 1000}k`} />
                            <Tooltip contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '0.5rem', color: 'var(--color-foreground)' }} itemStyle={{ color: 'var(--color-foreground)' }} formatter={value => [formatCurrency(value), 'Amount']} />
                            <Legend />
                            <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </section>
                </>
              )}
            </>
          )}
          {location.pathname !== "/dashboard" && <Breadcrumbs />}
          <Outlet />
        </div>
        <Footer />
      </main>
    </div>
  );
};

export default Dashboard;
