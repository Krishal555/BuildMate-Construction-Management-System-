// src/App.jsx
import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import LandingPage from "./pages/Dashboard/LandingPage.jsx";
import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Login/Register.jsx";
import ForgotPassword from "./pages/Login/ForgotPassword.jsx";
import ResetPassword from "./pages/Login/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard/Dashboard.jsx";

import Projects from "./pages/Dashboard/Projects/Projects.jsx";
import Materials from "./pages/Dashboard/Materials/Materials.jsx";
import Suppliers from "./pages/Dashboard/Suppliers/Suppliers.jsx";
import Requests from "./pages/Dashboard/PurchaseRequests/PurchaseRequests.jsx";

import { getProfile } from "./services/authService.js";
import Loading from "./components/ui/loading/loading.jsx";
import AppNavbar from "./components/navbar/AppNavbar.jsx";

// 🔒 Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

// 🔓 Public Route Wrapper (for login/register only)
const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  if (token) return <Navigate to="/dashboard" replace />;
  return children;
};

// Navbar Wrapper to hide on certain pages
const NavbarWrapper = ({ children }) => {
  const location = useLocation();
  const hideNavbarPaths = ["/login", "/register", "/forgot-password", "/reset-password"];
  const showNavbar = !hideNavbarPaths.includes(location.pathname);

  const user = JSON.parse(localStorage.getItem("user")) || null;

  return (
    <>
      {showNavbar && <AppNavbar user={user} />}
      {children}
    </>
  );
};

function App() {
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setCheckingLogin(false);
        return;
      }

      try {
        const res = await getProfile(token);
        if (res.success) {
          setIsLoggedIn(true);
          localStorage.setItem("user", JSON.stringify(res.user));
        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      } catch (err) {
        console.error("Auto-login error:", err);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      } finally {
        setCheckingLogin(false);
      }
    };

    checkLogin();
  }, []);

  if (checkingLogin) return <Loading message="Checking login status..." />;

  return (
    <Router>
      <NavbarWrapper>
        <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Login */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login setIsLoggedIn={setIsLoggedIn} />
              </PublicRoute>
            }
          />

          {/* Register */}
          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register setIsLoggedIn={setIsLoggedIn} />
              </PublicRoute>
            }
          />

          {/* Forgot Password */}
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Reset Password (no PublicRoute wrapping) */}
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Dashboard + Child Routes */}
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

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </NavbarWrapper>
    </Router>
  );
}

export default App;
