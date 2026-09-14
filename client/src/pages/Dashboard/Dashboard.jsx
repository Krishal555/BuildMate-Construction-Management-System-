import React, { useEffect, useState, useContext } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import DashboardSidebar from "../../components/sidebar/DashboardSidebar.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getDashboardStats } from "../../services/dashboardService.js";
import Footer from "../../components/ui/footer/Footer.jsx";
import { AuthContext } from "../../context/AuthContext.jsx";
import Header from "../../components/navbar/Header.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import { LogOut } from "lucide-react";


import EngineerDashboard from "./roles/EngineerDashboard.jsx";
import SupplierDashboard from "./roles/SupplierDashboard.jsx";
import ClientDashboard from "./roles/ClientDashboard.jsx";
import ContractorDashboard from "./roles/ContractorDashboard.jsx";
import { InformationCircleIcon } from "@heroicons/react/24/outline";

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 768 : false);
  const [, setBreadcrumbName] = useState("");

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleTrigger = () => setShowLogoutModal(true);
    window.addEventListener("triggerLogoutConfirmation", handleTrigger);
    return () => window.removeEventListener("triggerLogoutConfirmation", handleTrigger);
  }, []);

  useEffect(() => {
    if (user === null) navigate("/login", { replace: true });
    else if (user?.role === "admin") navigate("/admin/dashboard", { replace: true });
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

  const Sidebar = DashboardSidebar;

  const renderDashboardContent = () => {
    if (loading) return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        <Skeleton className="md:col-span-2 lg:col-span-3 h-96 rounded-3xl" />
        <Skeleton className="md:col-span-2 lg:col-span-1 h-96 rounded-3xl" />
      </div>
    );
    if (error) return <ErrorNotification message={error} onClose={() => setError("")} />;
    if (!dashboardData) return null;

    const props = { data: dashboardData, user };
    const activeMode = user.activeMode || user.role;

    switch (activeMode) {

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
        className="flex-1 min-h-screen flex flex-col transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] w-full"
        style={{
          marginLeft: isMobile ? 0 : (sidebarExpanded ? 240 : 68),
          willChange: "margin-left",
        }}
      >
        <Header />

        {/* Verification Alert Banner */}
        {["supplier", "engineer", "contractor"].includes(user.role) && !user.verified && (
          <div className="w-full bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-b border-amber-500/20 px-6 py-4 flex items-center justify-between animate-in slide-in-from-top duration-700">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-500 shadow-inner">
                <InformationCircleIcon className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  Verification Required
                </p>
                <p className="text-xs text-foreground-muted mt-0.5">
                  Your <span className="text-foreground font-semibold">{user.role}</span> profile is pending admin approval.
                  Access to project creation and advanced modules is restricted until verified.
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate("/dashboard/settings")}
              className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 text-xs font-black uppercase tracking-widest rounded-lg border border-amber-500/20 transition-all active:scale-95"
            >
              Complete Profile
            </button>
          </div>
        )}

        {/* CONTENT WRAPPER */}
        <div className="flex-1 px-4 sm:px-6 md:px-10 py-8 w-full space-y-6">

          {/* DASHBOARD ROOT */}
          {location.pathname === "/dashboard" && (
            <div key="dashboard-root" className="page-container animate-fade-up">
              {renderDashboardContent()}
            </div>
          )}

          {/* OTHER ROUTES */}
          {location.pathname !== "/dashboard" && (
            <div key={location.pathname} className="page-container animate-fade-up">
              <Outlet context={{ setBreadcrumbName }} />
            </div>
          )}
        </div>

        <Footer />
      </main>

      {/* Whole-page stacked Logout Confirmation Modal */}
      <Modal
        title={
          <span className="flex items-center gap-2.5 text-rose-500 font-black">
            <LogOut size={18} className="shrink-0 animate-bounce" />
            <span>Confirm Sign Out</span>
          </span>
        }
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        footer={(
          <div className="flex gap-2.5 justify-end w-full sm:w-auto">
            <Button
              variant="secondary"
              onClick={() => setShowLogoutModal(false)}
              className="px-4 py-2 cursor-pointer active:scale-95 text-xs font-bold transition-all rounded-xl"
            >
              Keep Session
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="px-4 py-2 cursor-pointer active:scale-95 text-xs font-bold transition-all rounded-xl bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-500/10"
            >
              Sign Out
            </Button>
          </div>
        )}
      >
        <p className="text-xs text-foreground-muted leading-relaxed font-medium">
          Are you sure you want to end your active session and sign out of BuildMate? Any unsaved telemetry or active reports will need to be reloaded.
        </p>
      </Modal>
    </div>
  );
};

export default Dashboard;
