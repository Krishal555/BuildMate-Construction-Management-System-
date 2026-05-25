// src/App.jsx
import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate, useLocation } from "react-router-dom";

import LandingPage from "./pages/Dashboard/LandingPage.jsx";

import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Login/Register.jsx";
import ForgotPassword from "./pages/Login/ForgotPassword.jsx";
import ResetPassword from "./pages/Login/ResetPassword.jsx";

import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import Projects from "./pages/Projects/Projects.jsx";
import ProjectDetail from "./pages/Projects/ProjectDetail.jsx";
import ProjectForm from "./pages/Projects/ProjectForm.jsx";
import DailyTracking from "./pages/Projects/DailyTracking.jsx";

import ProjectInvitations from "./pages/Projects/ProjectInvitations.jsx";
import Notifications from "./pages/Notifications/Notifications.jsx";
import Settings from "./pages/Dashboard/Settings.jsx";
import Checkout from "./pages/PurchaseRequests/Checkout.jsx";
import Receipts from "./pages/PurchaseRequests/Receipts.jsx";
import PaymentVerification from "./pages/PurchaseRequests/PaymentVerification.jsx";
import Reports from "./pages/Reports/Reports.jsx";

// Advanced Modules UI Placeholders
import GanttDashboard from "./pages/Gantt/GanttDashboard.jsx";
import RiskDashboard from "./pages/Risk/RiskDashboard.jsx";
import CostDashboard from "./pages/Cost/CostDashboard.jsx";
import ActivityHeatmap from "./pages/Analytics/ActivityHeatmap.jsx";

import GlobalResources from "./pages/Resources/GlobalResources.jsx";
import AdminResources from "./pages/Resources/AdminResources.jsx";
import SupplierMarketplace from "./pages/Resources/SupplierMarketplace.jsx";

// Nepal Construction Intelligence Platform Modules
import SmartCostEstimator from "./pages/Estimator/SmartCostEstimator.jsx";
import ContractorMarketplace from "./pages/Contractors/ContractorMarketplace.jsx";
import AIAssistant from "./pages/AIAssistant/AIAssistant.jsx";
import RatesDashboard from "./pages/Rates/RatesDashboard.jsx";
import MaterialTracker from "./pages/MaterialTracker/MaterialTracker.jsx";
// import DocumentManagement from "./pages/Documents/DocumentManagement.jsx"; (Removed)

// Admin Module
import AdminLayout from "./layouts/AdminLayout.jsx";
import AdminDashboard from "./pages/Admin/AdminDashboard.jsx";
import UserManagement from "./pages/Admin/UserManagement.jsx";
import TenantManagement from "./pages/Admin/TenantManagement.jsx";
import RoleManagement from "./pages/Admin/RoleManagement.jsx";
import ContractorSupplierManagement from "./pages/Admin/ContractorSupplierManagement.jsx";
import InventoryManagement from "./pages/Admin/InventoryManagement.jsx";
import FinancialManagement from "./pages/Admin/FinancialManagement.jsx";
import SystemSettings from "./pages/Admin/SystemSettings.jsx";
import AuditLogs from "./pages/Admin/AuditLogs.jsx";
import NotificationCenter from "./pages/Admin/NotificationCenter.jsx";
import LabourManagement from "./pages/Admin/LabourManagement.jsx";
import VerificationQueue from "./pages/Admin/VerificationQueue.jsx";

import { AuthContext } from "./context/AuthContext.jsx";
import SafeNavigate from "./components/SafeNavigate.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { UserProfileProvider } from "./context/UserProfileContext.jsx";
import Loading from "./components/ui/loading/loading.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import CommandPalette from "./components/ui/CommandPalette.jsx";
import { getProjectById } from "./services/dashboardService.js";

// -------------------- Protected Routes --------------------
// `SafeNavigate` is provided from components/SafeNavigate.jsx to avoid circular imports

const ProtectedRoute = ({ children, role }) => {
  const { user } = React.useContext(AuthContext);
  const activeMode = user?.activeMode || user?.role;

  if (!user) return <SafeNavigate to="/login" replace />;
  if (role && activeMode !== role && user?.role !== role) return <SafeNavigate to="/dashboard" replace />;

  return children;
};

const AdminRoute = ({ children }) => {
  const { user } = React.useContext(AuthContext);

  if (!user) return <SafeNavigate to="/login" replace />;
  if (user.role !== "admin") return <SafeNavigate to="/dashboard" replace />;

  return <AdminLayout>{children}</AdminLayout>;
};

const AccessDenied = () => (
  <div className="p-8 rounded-xl border border-border bg-card text-foreground">
    <h1 className="text-2xl font-semibold">Access Denied</h1>
    <p className="mt-2 text-sm text-foreground-muted">Your current mode does not allow access to this workspace area.</p>
  </div>
);

const ModeRoute = ({ children, modes }) => {
  const { user } = React.useContext(AuthContext);
  const activeMode = user?.activeMode || user?.role;

  if (!user) return <SafeNavigate to="/login" replace />;
  if (user.role === "admin" || modes.includes(activeMode)) return children;
  return <AccessDenied />;
};

const ProjectRoute = ({ children }) => {
  const { id } = useParams();
  const { user } = React.useContext(AuthContext);
  const [loadingProject, setLoadingProject] = useState(true);
  const [projectAllowed, setProjectAllowed] = useState(false);

  useEffect(() => {
    const checkAccess = async () => {
      if (!user || !id) {
        setProjectAllowed(false);
        setLoadingProject(false);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        await getProjectById(token, id);
        setProjectAllowed(true);
      } catch (err) {
        setProjectAllowed(false);
      } finally {
        setLoadingProject(false);
      }
    };

    checkAccess();
  }, [id, user]);

  if (loadingProject) return <Loading message="Checking project access..." />;
  if (!projectAllowed) return <AccessDenied />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user } = React.useContext(AuthContext);
  if (!user) return children;

  const target = user.role === "admin" ? "/admin/dashboard" : "/dashboard";
  return <SafeNavigate to={target} replace />;
};

// -------------------- App --------------------
function App() {
  const { loading } = React.useContext(AuthContext);

  if (loading) return <Loading message="Syncing workspace..." />;

  return (
    <ToastProvider>
      <UserProfileProvider>
        <ErrorBoundary>
          <Router>
            <CommandPalette />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />


              {/* Dashboard with role-based sidebars */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}>
                <Route path="projects" element={<Projects />} />
                <Route path="projects/create" element={<ModeRoute modes={["engineer", "contractor"]}><ProjectForm /></ModeRoute>} />
                <Route path="projects/edit/:id" element={<ProjectRoute><ModeRoute modes={["engineer", "contractor"]}><ProjectForm /></ModeRoute></ProjectRoute>} />
                <Route path="projects/:id" element={<ProjectRoute><ProjectDetail /></ProjectRoute>} />
                <Route path="invitations" element={<ProjectInvitations />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="daily-tracking" element={<ModeRoute modes={["engineer", "contractor"]}><DailyTracking /></ModeRoute>} />
                <Route path="materials" element={<ModeRoute modes={["engineer", "contractor"]}><MaterialTracker /></ModeRoute>} />
                <Route path="suppliers" element={<ContractorMarketplace />} />
                <Route path="checkout/:id" element={<Checkout />} />
                <Route path="receipts" element={<Receipts />} />
                <Route path="requests" element={<SafeNavigate to="/dashboard/global-resources?tab=requests" replace />} />
                <Route path="settings" element={<Settings />} />
                <Route path="payment-verification" element={<PaymentVerification />} />
                <Route path="reports" element={<ModeRoute modes={["engineer", "contractor"]}><Reports /></ModeRoute>} />

                {/* Advanced Module Routes */}
                <Route path="projects/:id/gantt" element={<ProjectRoute><GanttDashboard /></ProjectRoute>} />
                <Route path="projects/:id/risks" element={<ProjectRoute><RiskDashboard /></ProjectRoute>} />
                <Route path="projects/:id/cost" element={<ProjectRoute><CostDashboard /></ProjectRoute>} />
                <Route path="projects/:id/heatmap" element={<ProjectRoute><ActivityHeatmap /></ProjectRoute>} />

                {/* Resources */}
                <Route path="global-resources" element={<GlobalResources />} />
                <Route path="admin-resources" element={<ProtectedRoute role="admin"><AdminResources /></ProtectedRoute>} />
                <Route path="supplier-marketplace" element={<ModeRoute modes={["supplier"]}><SupplierMarketplace /></ModeRoute>} />

                {/* Nepal Construction Intelligence Platform */}
                <Route path="estimator" element={<ModeRoute modes={["engineer", "contractor"]}><SmartCostEstimator /></ModeRoute>} />
                <Route path="ai-assistant" element={<AIAssistant />} />
                <Route path="rates" element={<RatesDashboard />} />
                {/* <Route path="documents" element={<DocumentManagement />} /> (Removed) */}
              </Route>

              {/* Admin Routes */}
              <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/users" element={<AdminRoute><UserManagement /></AdminRoute>} />
              <Route path="/admin/roles" element={<AdminRoute><RoleManagement /></AdminRoute>} />
              <Route path="/admin/tenants" element={<AdminRoute><TenantManagement /></AdminRoute>} />
              <Route path="/admin/vendors" element={<AdminRoute><ContractorSupplierManagement /></AdminRoute>} />
              <Route path="/admin/inventory" element={<AdminRoute><InventoryManagement /></AdminRoute>} />
              <Route path="/admin/financial" element={<AdminRoute><FinancialManagement /></AdminRoute>} />
              <Route path="/admin/audit-logs" element={<AdminRoute><AuditLogs /></AdminRoute>} />
              <Route path="/admin/notifications" element={<AdminRoute><NotificationCenter /></AdminRoute>} />
              <Route path="/admin/settings" element={<AdminRoute><SystemSettings /></AdminRoute>} />
              <Route path="/admin/labour" element={<AdminRoute><LabourManagement /></AdminRoute>} />
              <Route path="/admin/verifications" element={<AdminRoute><VerificationQueue /></AdminRoute>} />

              <Route path="*" element={<SafeNavigate to="/" replace />} />
            </Routes>
          </Router>
        </ErrorBoundary>
      </UserProfileProvider>
    </ToastProvider>
  );
}

export default App;
