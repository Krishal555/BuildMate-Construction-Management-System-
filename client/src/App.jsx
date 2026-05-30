// src/App.jsx
import React, { useEffect, useState, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, useParams, useNavigate, useLocation } from "react-router-dom";

// Lazy-loaded pages for code splitting
const LandingPage = lazy(() => import("./pages/Dashboard/LandingPage.jsx"));
const Login = lazy(() => import("./pages/Login/Login.jsx"));
const Register = lazy(() => import("./pages/Login/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/Login/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/Login/ResetPassword.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard.jsx"));
const Projects = lazy(() => import("./pages/Projects/Projects.jsx"));
const ProjectDetail = lazy(() => import("./pages/Projects/ProjectDetail.jsx"));
const ProjectForm = lazy(() => import("./pages/Projects/ProjectForm.jsx"));
const DailyTracking = lazy(() => import("./pages/Projects/DailyTracking.jsx"));
const ProjectInvitations = lazy(() => import("./pages/Projects/ProjectInvitations.jsx"));
const Notifications = lazy(() => import("./pages/Notifications/Notifications.jsx"));
const Settings = lazy(() => import("./pages/Dashboard/Settings.jsx"));
const Checkout = lazy(() => import("./pages/PurchaseRequests/Checkout.jsx"));
const Receipts = lazy(() => import("./pages/PurchaseRequests/Receipts.jsx"));
const PaymentVerification = lazy(() => import("./pages/PurchaseRequests/PaymentVerification.jsx"));
const Reports = lazy(() => import("./pages/Reports/Reports.jsx"));
const GanttDashboard = lazy(() => import("./pages/Gantt/GanttDashboard.jsx"));
const RiskDashboard = lazy(() => import("./pages/Risk/RiskDashboard.jsx"));
const CostDashboard = lazy(() => import("./pages/Cost/CostDashboard.jsx"));
const ActivityHeatmap = lazy(() => import("./pages/Analytics/ActivityHeatmap.jsx"));
const GlobalResources = lazy(() => import("./pages/Resources/GlobalResources.jsx"));
const AdminResources = lazy(() => import("./pages/Resources/AdminResources.jsx"));
const SupplierMarketplace = lazy(() => import("./pages/Resources/SupplierMarketplace.jsx"));
const SupplierMyOrders = lazy(() => import("./pages/Supplier/MyOrders.jsx"));
const SmartCostEstimator = lazy(() => import("./pages/Estimator/SmartCostEstimator.jsx"));
const ContractorMarketplace = lazy(() => import("./pages/Contractors/ContractorMarketplace.jsx"));
const AIAssistant = lazy(() => import("./pages/AIAssistant/AIAssistant.jsx"));
const RatesDashboard = lazy(() => import("./pages/Rates/RatesDashboard.jsx"));
const MaterialTracker = lazy(() => import("./pages/MaterialTracker/MaterialTracker.jsx"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout.jsx"));
const AdminDashboard = lazy(() => import("./pages/Admin/AdminDashboard.jsx"));
const UserManagement = lazy(() => import("./pages/Admin/UserManagement.jsx"));
const TenantManagement = lazy(() => import("./pages/Admin/TenantManagement.jsx"));
const RoleManagement = lazy(() => import("./pages/Admin/RoleManagement.jsx"));
const ContractorSupplierManagement = lazy(() => import("./pages/Admin/ContractorSupplierManagement.jsx"));
const InventoryManagement = lazy(() => import("./pages/Admin/InventoryManagement.jsx"));
const FinancialManagement = lazy(() => import("./pages/Admin/FinancialManagement.jsx"));
const SystemSettings = lazy(() => import("./pages/Admin/SystemSettings.jsx"));
const AuditLogs = lazy(() => import("./pages/Admin/AuditLogs.jsx"));
const NotificationCenter = lazy(() => import("./pages/Admin/NotificationCenter.jsx"));
const LabourManagement = lazy(() => import("./pages/Admin/LabourManagement.jsx"));
const VerificationQueue = lazy(() => import("./pages/Admin/VerificationQueue.jsx"));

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
            <Suspense fallback={<Loading message="Loading page..." />}>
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
                <Route path="supplier/orders" element={<ModeRoute modes={["supplier"]}><SupplierMyOrders /></ModeRoute>} />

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
            </Suspense>
          </Router>
        </ErrorBoundary>
      </UserProfileProvider>
    </ToastProvider>
  );
}

export default App;
