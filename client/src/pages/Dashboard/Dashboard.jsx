import React, { useEffect, useState, useContext } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import DashboardSidebar from "../../components/sidebar/DashboardSidebar.jsx";
import AdminSidebar from "../../components/sidebar/AdminSidebar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getDashboardStats } from "../../services/dashboardService.js";
import Footer from "../../components/ui/footer/footer.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import { AuthContext } from "../../context/AuthContext.jsx";

// Role-based Dashboards
import AdminDashboard from "./roles/AdminDashboard.jsx";
import EngineerDashboard from "./roles/EngineerDashboard.jsx";
import SupplierDashboard from "./roles/SupplierDashboard.jsx";
import ClientDashboard from "./roles/ClientDashboard.jsx";

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, setUser } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [breadcrumbName, setBreadcrumbName] = useState(null);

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
        setDashboardData(data);
      } catch (err) {
        setError(err.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, location.pathname]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return null;

  const Sidebar = user.role === "admin" ? AdminSidebar : DashboardSidebar;

  const renderDashboardContent = () => {
    if (loading) return <Loading message="Loading dashboard..." />;
    if (error) return <ErrorNotification message={error} onClose={() => setError("")} />;
    if (!dashboardData) return null;

    switch (user?.role) {
      case "admin":
        return <AdminDashboard data={dashboardData} user={user} />;
      case "engineer":
      case "pm":
        return <EngineerDashboard data={dashboardData} user={user} />;
      case "supplier":
        return <SupplierDashboard data={dashboardData} user={user} />;
      case "client":
        return <ClientDashboard data={dashboardData} user={user} />;
      default:
        return <EngineerDashboard data={dashboardData} user={user} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar user={user} onExpandChange={setSidebarExpanded} />
      <main
        className="flex-1 min-h-screen flex flex-col"
        style={{
          marginLeft: sidebarExpanded ? 240 : 64,
          transition: `margin-left 0.45s cubic-bezier(0.22, 1, 0.36, 1)`,
          willChange: "margin-left",
        }}
      >
        <div className="flex-1 px-4 sm:px-6 md:px-8 py-8 w-full">
          {location.pathname === "/dashboard" && renderDashboardContent()}
          {location.pathname !== "/dashboard" && <Breadcrumbs customName={breadcrumbName} />}
          <Outlet context={{ setBreadcrumbName }} />
        </div>
        <Footer />
      </main>
    </div>
  );
};

export default Dashboard;
