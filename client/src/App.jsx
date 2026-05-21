// src/App.jsx
import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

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
import PurchaseRequests from "./pages/PurchaseRequests/PurchaseRequests.jsx";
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
import { ToastProvider } from "./context/ToastContext.jsx";
import { UserProfileProvider } from "./context/UserProfileContext.jsx";
import Loading from "./components/ui/loading/loading.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import CommandPalette from "./components/ui/CommandPalette.jsx";

// -------------------- Protected Routes --------------------
const ProtectedRoute = ({ children, role }) => {
  const { user } = React.useContext(AuthContext);

  if (!user) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to="/dashboard" replace />;

  return children;
};

const AdminRoute = ({ children }) => {
  const { user } = React.useContext(AuthContext);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;

  return <AdminLayout>{children}</AdminLayout>;
};

const PublicRoute = ({ children }) => {
  const { user } = React.useContext(AuthContext);
  return user ? <Navigate to="/dashboard" replace /> : children;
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
                <Route path="projects/create" element={<ProjectForm />} />
                <Route path="projects/edit/:id" element={<ProjectForm />} />
                <Route path="projects/:id" element={<ProjectDetail />} />
                <Route path="invitations" element={<ProjectInvitations />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="daily-tracking" element={<DailyTracking />} />
                <Route path="materials" element={<MaterialTracker />} />
                <Route path="suppliers" element={<ContractorMarketplace />} />
                <Route path="checkout/:id" element={<Checkout />} />
                <Route path="receipts" element={<Receipts />} />
                <Route path="requests" element={<PurchaseRequests />} />
                <Route path="settings" element={<Settings />} />
                <Route path="payment-verification" element={<PaymentVerification />} />
                <Route path="reports" element={<Reports />} />

                {/* Advanced Module Routes */}
                <Route path="projects/:id/gantt" element={<GanttDashboard />} />
                <Route path="projects/:id/risks" element={<RiskDashboard />} />
                <Route path="projects/:id/cost" element={<CostDashboard />} />
                <Route path="projects/:id/heatmap" element={<ActivityHeatmap />} />

                {/* Resources */}
                <Route path="global-resources" element={<GlobalResources />} />
                <Route path="admin-resources" element={<ProtectedRoute role="admin"><AdminResources /></ProtectedRoute>} />
                <Route path="supplier-marketplace" element={<SupplierMarketplace />} />

                {/* Nepal Construction Intelligence Platform */}
                <Route path="estimator" element={<SmartCostEstimator />} />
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

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </ErrorBoundary>
      </UserProfileProvider>
    </ToastProvider>
  );
}

export default App;
