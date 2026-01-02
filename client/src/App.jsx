import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import LandingNavbar from "./components/navbar/LandingNavbar.jsx";
import LandingPage from "./pages/Dashboard/LandingPage.jsx";

import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Login/Register.jsx";
import ForgotPassword from "./pages/Login/ForgotPassword.jsx";
import ResetPassword from "./pages/Login/ResetPassword.jsx";

import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import Projects from "./pages/Projects/Projects.jsx";
import Materials from "./pages/Materials/Materials.jsx";
import Suppliers from "./pages/Suppliers/Suppliers.jsx";
import Requests from "./pages/PurchaseRequests/PurchaseRequests.jsx";

import { getProfile } from "./services/authService.js";
import Loading from "./components/ui/loading/loading.jsx";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? <Navigate to="/dashboard" replace /> : children;
};

function App() {
  const [checkingLogin, setCheckingLogin] = useState(true);

  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("token");
      if (!token) return setCheckingLogin(false);

      try {
        const res = await getProfile(token);
        if (res?.success) {
          localStorage.setItem("user", JSON.stringify(res.user));
        } else {
          localStorage.clear();
        }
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
      {/* 🌍 Landing Navbar ONLY */}
      {/* <LandingNavbar /> */}

      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* 📊 Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route path="projects" element={<Projects />} />
          <Route path="materials" element={<Materials />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="requests" element={<Requests />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
