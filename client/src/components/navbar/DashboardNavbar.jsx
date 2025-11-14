// src/components/navbar/DashboardNavbar.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { logoutUser } from "../../services/authService.js";
import "../../styles/dashboardNavbar.css";

const DashboardNavbar = ({ user, setUser }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();           // clear localStorage
    setUser(null);          // update App state
    // Use setTimeout to ensure state update finishes before redirect
    setTimeout(() => navigate("/login", { replace: true }), 0);
  };

  return (
    <nav className="dashboard-navbar">
      <div className="navbar-left">
        <span className="dashboard-logo">BuildMate</span>
        <ul className="navbar-links">
          <li><Link to="/dashboard/projects" className="nav-link">Projects</Link></li>
          <li><Link to="/dashboard/materials" className="nav-link">Materials</Link></li>
          <li><Link to="/dashboard/suppliers" className="nav-link">Suppliers</Link></li>
          <li><Link to="/dashboard/requests" className="nav-link">Purchase Requests</Link></li>
        </ul>
      </div>

      <div className="navbar-right">
        <span className="user-greeting">Hello, {user?.name || "Guest"}</span>
        <button className="btn-logout" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </nav>
  );
};

export default DashboardNavbar;
