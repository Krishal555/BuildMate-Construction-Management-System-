import React, { useEffect, useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import AppNavbar from "../../components/navbar/AppNavbar.jsx";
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
import ongoingIcon from "../../assets/project.png";
import completedIcon from "../../assets/project.png";
import revenueIcon from "../../assets/project.png";
import expenseIcon from "../../assets/project.png";

const COLORS = ["#facc15", "#3b82f6", "#10b981", "#f87171"]; // yellow, blue, green, red

const Dashboard = () => {
  const [user, setUser] = useState();
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [chartData, setChartData] = useState({ projectStatus: [], monthlyFinance: [] });

  const navigate = useNavigate();

  // Check authentication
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

  // Fetch stats & chart data
  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const data = await getDashboardStats(token);

        if (!data || data.error) {
          setError(data?.error || "Failed to fetch dashboard stats.");
          return;
        }

        // Cards
        setStats([
          { title: "Total Projects", value: data.projects || 0, icon: projectIcon, path: "/dashboard/projects" },
          { title: "Materials", value: data.materials || 0, icon: materialIcon, path: "/dashboard/materials" },
          { title: "Suppliers", value: data.suppliers || 0, icon: supplierIcon, path: "/dashboard/suppliers" },
          { title: "Purchase Requests", value: data.purchaseRequests || 0, icon: requestIcon, path: "/dashboard/requests" },
          { title: "Total Expenses", value: `NPR ${data.expenses || 0}`, icon: expenseIcon, path: "/dashboard/reports" },
        ]);

        // Chart data
        setChartData({
          projectStatus: [
            { name: "Planned", value: data.plannedProjects || 0 },
            { name: "Ongoing", value: data.ongoingProjects || 0 },
            { name: "Completed", value: data.completedProjects || 0 },
            { name: "On Hold", value: data.onHoldProjects || 0 },
          ],
          monthlyFinance: data.monthlyFinance || [
            { month: "Jan", revenue: 0, expenses: 0 },
            { month: "Feb", revenue: 0, expenses: 0 },
            { month: "Mar", revenue: 0, expenses: 0 },
            { month: "Apr", revenue: 0, expenses: 0 },
            { month: "May", revenue: 0, expenses: 0 },
            { month: "Jun", revenue: 0, expenses: 0 },
          ],
        });
      } catch (err) {
        setError(err.message || "Something went wrong while loading the dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return null;

  return (
    <div className="mt-[75px] min-h-screen w-screen flex flex-col overflow-x-hidden bg-background text-foreground font-inter animate-fadeIn">
      
      <main className="flex-1 w-full px-8 py-12 md:px-6 md:py-8 sm:px-4 sm:py-6">
        <h1 className="text-4xl sm:text-2xl font-extrabold text-center mb-10 animate-slideDown">
          Welcome, {user?.name || "Guest"}!
        </h1>

        {loading && <Loading message="Loading dashboard..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {/* Summary Cards */}
        {!loading && !error && stats.length > 0 && (
          <div className="grid gap-6 w-full mb-12 grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:gap-4">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                onClick={() => navigate(stat.path)}
                className="bg-cardBg border border-borderColor rounded-xl shadow-card p-6 sm:p-4 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)] hover:bg-[#1f2a45] animate-slideUp flex flex-col items-center"
              >
                <img src={stat.icon} alt={stat.title} className="w-16 h-16 mb-3 rounded-lg object-cover" />
                <p className="text-gray-400 text-sm font-medium mb-1">{stat.title}</p>
                <p className="text-2xl sm:text-xl font-bold text-foreground">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Charts Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Project Status Pie Chart */}
          <div className="bg-cardBg border border-borderColor rounded-xl shadow-card p-6">
            <h2 className="text-xl font-bold mb-4 text-center">Project Status</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={chartData.projectStatus}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {chartData.projectStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Monthly Revenue vs Expenses Bar Chart */}
          <div className="bg-cardBg border border-borderColor rounded-xl shadow-card p-6">
            <h2 className="text-xl font-bold mb-4 text-center">Monthly Revenue vs Expenses</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.monthlyFinance}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="revenue" fill="#10b981" name="Revenue" />
                <Bar dataKey="expenses" fill="#f87171" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-12 animate-slideUp">
          <Outlet />
        </div>
      </main>

      <footer className="bg-cardBg text-foreground border-t border-borderColor rounded-t-xl p-8 md:p-6 sm:p-4 grid gap-8 w-full grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        <p className="text-center">&copy; 2025 BuildMate. All rights reserved.</p>
        <div className="flex flex-col gap-2 items-center">
          <a className="text-slate-300 hover:text-accent transition" href="/privacy">Privacy Policy</a>
          <a className="text-slate-300 hover:text-accent transition" href="/terms">Terms of Service</a>
          <a className="text-slate-300 hover:text-accent transition" href="/contact">Contact</a>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;
