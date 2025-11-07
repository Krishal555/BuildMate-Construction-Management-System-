// src/pages/dashboard/Dashboard.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar/Navbar";
import Sidebar from "../../components/sidebar/Sidebar";
import { getDashboardStats } from "../../services/dashboardService";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState([
    { title: "Projects", value: 0 },
    { title: "Materials", value: 0 },
    { title: "Suppliers", value: 0 },
    { title: "Purchase Requests", value: 0 },
  ]);

  useEffect(() => {
    // get user from localStorage
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!storedUser || !token) {
      navigate("/login"); // redirect if not logged in
      return;
    }

    setUser(storedUser);

    // fetch dashboard stats
    const fetchStats = async () => {
      const data = await getDashboardStats(token);
      if (data) {
        setStats([
          { title: "Projects", value: data.projects },
          { title: "Materials", value: data.materials },
          { title: "Suppliers", value: data.suppliers },
          { title: "Purchase Requests", value: data.purchaseRequests },
        ]);
      }
    };

    fetchStats();
  }, [navigate]);

  if (!user) return null; // prevent flicker

  return (
    <div className="dashboard-container">
      <Sidebar />

      <div className="main-content">
        {/* <Navbar /> */}

        <main className="dashboard-main">
          <h1 className="dashboard-title">Welcome, {user.name}!</h1>

          <div className="dashboard-stats">
            {stats.map((stat, index) => (
              <div key={index} className="stat-card">
                <p className="stat-title">{stat.title}</p>
                <p className="stat-value">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="dashboard-section">
            <h2>Recent Activity</h2>
            <p>This section can include charts, tables, or logs.</p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
