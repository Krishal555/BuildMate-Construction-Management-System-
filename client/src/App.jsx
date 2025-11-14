import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/Dashboard/LandingPage";
import Login from "./pages/Login/Login";
import Register from "./pages/Login/Register";
import Dashboard from "./pages/Dashboard/Dashboard";
import { getProfile } from "./services/authService";
import Loading from "./components/ui/loading/loading.jsx"; 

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
          localStorage.setItem("user", JSON.stringify(res.user)); // ensure user info is stored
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



if (checkingLogin) {
  return <Loading message="Checking login status..." />;
}


  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <Login setIsLoggedIn={setIsLoggedIn} />}
        />
        <Route
          path="/register"
          element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <Register setIsLoggedIn={setIsLoggedIn} />}
        />
        <Route
          path="/dashboard"
          element={isLoggedIn ? <Dashboard /> : <Navigate to="/login" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
