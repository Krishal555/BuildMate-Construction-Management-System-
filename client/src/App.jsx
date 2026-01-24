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
import Materials from "./pages/Materials/Materials.jsx";
import Suppliers from "./pages/Suppliers/Suppliers.jsx";
import PurchaseRequests from "./pages/PurchaseRequests/PurchaseRequests.jsx";

import GlobalResources from "./pages/Resources/GlobalResources.jsx";
import AdminResources from "./pages/Resources/AdminResources.jsx";

import { getProfile } from "./services/authService.js";
import Loading from "./components/ui/loading/loading.jsx";

// -------------------- Protected Routes --------------------
const ProtectedRoute = ({ children, role }) => {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  if (!token) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to="/dashboard" replace />;

  return children;
};

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? <Navigate to="/dashboard" replace /> : children;
};

// -------------------- App --------------------
function App() {
  const [checkingLogin, setCheckingLogin] = useState(true);

  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("token");
      if (!token) return setCheckingLogin(false);

      try {
        const res = await getProfile(token);
        if (res?.success) localStorage.setItem("user", JSON.stringify(res.user));
        else localStorage.clear();
      } catch {
        localStorage.clear();
      } finally {
        setCheckingLogin(false);
      }
    };
    checkLogin();
  }, []);

  if (checkingLogin) return <Loading message="Checking login status..." />;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Dashboard with role-based sidebars */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>}>
          <Route path="projects" element={<Projects />} />
          <Route path="materials" element={<Materials />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="requests" element={<PurchaseRequests />} />

          {/* Resources */}
          <Route path="global-resources" element={<GlobalResources />} />
          <Route path="admin-resources" element={<ProtectedRoute role="admin"><AdminResources /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
