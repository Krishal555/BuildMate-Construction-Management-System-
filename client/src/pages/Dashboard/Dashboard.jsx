import React, { useEffect, useState } from "react";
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

const COLORS = ["#facc15", "#3b82f6", "#10b981", "#f87171"];

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState();
  const [stats, setStats] = useState([]);
  const [chartData, setChartData] = useState({ projectStatus: [], monthlyFinance: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load user
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const token = localStorage.getItem("token");
      if (!storedUser || !token) setUser(null);
      else setUser(storedUser);
    } catch {
      setUser(null);
    }
  }, []);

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
          { title: "Total Projects", value: data.projects || 0, icon: "📋", color: "bg-blue-500/20", iconColor: "text-blue-400", path: "/dashboard/projects" },
          { title: "Materials", value: data.materials || 0, icon: "🏗️", color: "bg-yellow-500/20", iconColor: "text-yellow-400", path: "/dashboard/materials" },
          { title: "Suppliers", value: data.suppliers || 0, icon: "🤝", color: "bg-green-500/20", iconColor: "text-green-400", path: "/dashboard/suppliers" },
          { title: "Purchase Requests", value: data.purchaseRequests || 0, icon: "📝", color: "bg-purple-500/20", iconColor: "text-purple-400", path: "/dashboard/requests" },
          { title: "Resources", value: "View All", icon: "📚", color: "bg-orange-500/20", iconColor: "text-orange-400", path: user?.role === "admin" ? "/dashboard/admin-resources" : "/dashboard/global-resources" },
        ]);

        setChartData({
          projectStatus: [
            { name: "Planned", value: data.plannedProjects || 0 },
            { name: "Ongoing", value: data.ongoingProjects || 0 },
            { name: "Completed", value: data.completedProjects || 0 },
            { name: "On Hold", value: data.onHoldProjects || 0 },
          ],
          monthlyFinance: data.monthlyFinance || [
            { month: "Jan", revenue: 500000, expenses: 300000 },
            { month: "Feb", revenue: 750000, expenses: 450000 },
            { month: "Mar", revenue: 600000, expenses: 350000 },
            { month: "Apr", revenue: 900000, expenses: 550000 },
            { month: "May", revenue: 850000, expenses: 500000 },
            { month: "Jun", revenue: 1000000, expenses: 600000 },
          ],
        });
      } catch {
        setError("Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, location.pathname]);

  const formatCurrency = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

  const totalRevenue = chartData.monthlyFinance.reduce((sum, item) => sum + (item.revenue || 0), 0);
  const totalExpenses = chartData.monthlyFinance.reduce((sum, item) => sum + (item.expenses || 0), 0);
  const netProfit = totalRevenue - totalExpenses;

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return null;

  const Sidebar = user.role === "admin" ? AdminSidebar : DashboardSidebar;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar user={user} setUser={setUser} />

      <main className="flex-1 pt-20 md:pt-10 md:ml-64 px-4 sm:px-6 md:px-8 py-6 transition-all">
        {location.pathname === "/dashboard" && (
          <>
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl md:text-4xl font-bold mb-2 animate-fade-in">
                Welcome back, <span className="text-accent">{user.name}</span> 
              </h1>
              <p className="text-gray-400 animate-fade-in">
                Here's what's happening with your construction projects today.
              </p>
            </div>

            {loading && <Loading message="Loading dashboard..." />}
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}

            {!loading && !error && (
              <>
                {/* Stats Cards */}
                <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
                  {stats.map((stat, idx) => (
                    <button key={idx} onClick={() => navigate(stat.path)} className="card p-4 flex flex-col justify-between gap-4 group hover:shadow-lg transition-shadow">
                      <div className="flex items-center gap-4">
                        <div className={`${stat.color} w-12 h-12 rounded-xl flex items-center justify-center`}>
                          <span className={`text-2xl ${stat.iconColor}`}>{stat.icon}</span>
                        </div>
                        <div className="text-left">
                          <div className="text-sm text-gray-400">{stat.title}</div>
                          <div className="text-xl md:text-2xl font-bold">{stat.value}</div>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                        <span className="text-xs text-gray-500">View Details</span>
                        <svg className="w-4 h-4 text-gray-500 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </button>
                  ))}
                </section>

                {/* Financial Overview */}
                <div className="card p-6 mb-8">
                  <h2 className="text-xl font-bold mb-6">Financial Overview</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-green-500/10 p-4 rounded-xl">
                      <div className="text-sm text-gray-400 mb-1">Total Revenue</div>
                      <div className="text-2xl font-bold text-green-400">{formatCurrency(totalRevenue)}</div>
                    </div>
                    <div className="bg-red-500/10 p-4 rounded-xl">
                      <div className="text-sm text-gray-400 mb-1">Total Expenses</div>
                      <div className="text-2xl font-bold text-red-400">{formatCurrency(totalExpenses)}</div>
                    </div>
                    <div className={`${netProfit >= 0 ? 'bg-blue-500/10' : 'bg-red-500/10'} p-4 rounded-xl`}>
                      <div className="text-sm text-gray-400 mb-1">Net Profit</div>
                      <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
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
                      <div className="text-sm text-gray-400">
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
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #374151', borderRadius: '0.5rem' }} formatter={value => [`${value} Projects`, 'Count']} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="card p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h2 className="text-lg font-bold">Monthly Financial Performance</h2>
                      <div className="text-sm text-gray-400">Last 6 months</div>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData.monthlyFinance}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                          <YAxis stroke="#9ca3af" fontSize={12} tickFormatter={value => `${value / 1000}k`} />
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #374151', borderRadius: '0.5rem' }} formatter={value => [formatCurrency(value), 'Amount']} />
                          <Legend />
                          <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4,4,0,0]} />
                          <Bar dataKey="expenses" name="Expenses" fill="#f87171" radius={[4,4,0,0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </section>
              </>
            )}
          </>
        )}
        <Outlet />
        
      </main>
    </div>
  );
};

export default Dashboard;
