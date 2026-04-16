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

import AdminDashboard from "./roles/AdminDashboard.jsx";
import EngineerDashboard from "./roles/EngineerDashboard.jsx";
import SupplierDashboard from "./roles/SupplierDashboard.jsx";
import ClientDashboard from "./roles/ClientDashboard.jsx";
import ContractorDashboard from "./roles/ContractorDashboard.jsx";
import { InformationCircleIcon } from "@heroicons/react/24/outline";

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, refreshUser } = useContext(AuthContext);

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [breadcrumbName, setBreadcrumbName] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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
        if (data?.success === false) {
          setError(data.message || "Failed to load dashboard data.");
        } else {
          setDashboardData(data?.data || data);
        }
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

    const props = { data: dashboardData, user };

    switch (user.role) {
      case "admin":
        return <AdminDashboard {...props} />;
      case "engineer":
        return <EngineerDashboard {...props} />;
      case "pm":
        return <EngineerDashboard {...props} isPM={true} />;
      case "contractor":
        return <ContractorDashboard {...props} />;
      case "supplier":
        return <SupplierDashboard {...props} />;
      case "client":
        return <ClientDashboard {...props} />;
      default:
        return <EngineerDashboard {...props} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">

      {/* SIDEBAR (smooth animation preserved) */}
      <Sidebar user={user} onExpandChange={setSidebarExpanded} />

      {/* MAIN */}
      <main
        className="flex-1 min-h-screen flex flex-col transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] w-full"
        style={{
          marginLeft: isMobile ? 0 : (sidebarExpanded ? 240 : 64),
          willChange: "margin-left",
        }}
      >

        {/* Verification Alert Banner */}
        {["supplier", "engineer"].includes(user.role) && !user.verified && (
          <div className="w-full bg-amber-500/10 border-b border-amber-500/20 px-6 py-3 flex items-center justify-between animate-in slide-in-from-top duration-500">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500">
                <InformationCircleIcon className="w-5 h-5 transition-transform hover:scale-110" />
              </div>
              <p className="text-sm font-semibold text-amber-500/90">
                <span className="font-black mr-2 uppercase tracking-tight text-amber-500">Notice:</span>
                Your account is currently <span className="underline decoration-amber-500/30">pending admin verification</span>.
                CRUD operations on projects are restricted until verified.
              </p>
            </div>
          </div>
        )}

        {/* CONTENT WRAPPER */}
        <div className="flex-1 px-4 sm:px-6 md:px-10 py-8 w-full space-y-6">

          {/* DASHBOARD ROOT */}
          {location.pathname === "/dashboard" && renderDashboardContent()}

          {/* OTHER ROUTES */}
          {location.pathname !== "/dashboard" && (
            <div className="animate-fade-in">
              <Breadcrumbs customName={breadcrumbName} />
            </div>
          )}

          <Outlet context={{ setBreadcrumbName }} />
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default Dashboard;