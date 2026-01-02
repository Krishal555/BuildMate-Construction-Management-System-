import React, { useEffect, useState } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import DashboardSidebar from "../../components/sidebar/DashboardSidebar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getDashboardStats } from "../../services/dashboardService.js";

import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer
} from "recharts";

import projectIcon from "../../assets/project.png";
import materialIcon from "../../assets/building-materials.png";
import supplierIcon from "../../assets/supplier.png";
import requestIcon from "../../assets/purchaseRequest.png";
import expenseIcon from "../../assets/project.png";

const COLORS = ["#facc15", "#3b82f6", "#10b981", "#f87171"];

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState();
  const [stats, setStats] = useState([]);
  const [chartData, setChartData] = useState({ projectStatus: [], monthlyFinance: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Authentication check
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

  // Fetch dashboard stats
  useEffect(() => {
    if (!user || location.pathname !== "/dashboard") return;

    const fetchStats = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const data = await getDashboardStats(token);

        setStats([
          { title: "Total Projects", value: data.projects || 0, icon: projectIcon, path: "/dashboard/projects" },
          { title: "Materials", value: data.materials || 0, icon: materialIcon, path: "/dashboard/materials" },
          { title: "Suppliers", value: data.suppliers || 0, icon: supplierIcon, path: "/dashboard/suppliers" },
          { title: "Purchase Requests", value: data.purchaseRequests || 0, icon: requestIcon, path: "/dashboard/requests" },
          { title: "Total Expenses", value: `NPR ${data.expenses || 0}`, icon: expenseIcon, path: "/dashboard/reports" },
        ]);

        setChartData({
          projectStatus: [
            { name: "Planned", value: data.plannedProjects || 0 },
            { name: "Ongoing", value: data.ongoingProjects || 0 },
            { name: "Completed", value: data.completedProjects || 0 },
            { name: "On Hold", value: data.onHoldProjects || 0 },
          ],
          monthlyFinance: data.monthlyFinance || [],
        });
      } catch {
        setError("Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, location.pathname]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return null;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <DashboardSidebar user={user} setUser={setUser} />

      <main className="flex-1 pt-20 md:pt-10 md:ml-64 px-6 md:px-10 py-8 transition-all">
        {location.pathname === "/dashboard" && (
          <>
            <h1 className="text-3xl md:text-4xl font-extrabold mb-8 animate-fade-in">
              Welcome back, <span className="text-accent">{user.name}</span>
            </h1>

            {loading && <Loading message="Loading dashboard..." />}
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}

            {!loading && !error && (
              <section className="grid gap-6 mb-12 grid-cols-[repeat(auto-fit,minmax(220px,1fr))] animate-fade-in">
                {stats.map((stat, idx) => (
                  <button
                    key={idx}
                    onClick={() => navigate(stat.path)}
                    className="card flex flex-col items-center justify-center gap-2 p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 focus:ring-2 focus:ring-accent focus:outline-none"
                  >
                    <img src={stat.icon} alt={stat.title} className="w-16 h-16 mb-2" />
                    <span className="text-sm text-gray-400">{stat.title}</span>
                    <span className="text-xl font-bold">{stat.value}</span>
                  </button>
                ))}
              </section>
            )}

            {/* Charts */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="card p-6 rounded-xl shadow-md animate-fade-in">
                <h2 className="text-lg font-bold mb-4 text-center">Project Status</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={chartData.projectStatus} dataKey="value" label>
                      {chartData.projectStatus.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6 rounded-xl shadow-md animate-fade-in">
                <h2 className="text-lg font-bold mb-4 text-center">Monthly Revenue vs Expenses</h2>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData.monthlyFinance}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="revenue" fill="#10b981" />
                    <Bar dataKey="expenses" fill="#f87171" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}

        <Outlet />
      </main>
    </div>
  );
};

export default Dashboard;
