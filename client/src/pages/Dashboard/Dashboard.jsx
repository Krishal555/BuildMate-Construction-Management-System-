// src/pages/Dashboard/Dashboard.jsx

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardNavbar from "../../components/navbar/DashboardNavbar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getDashboardStats } from "../../services/dashboardService.js";
import "../../styles/dashboard.css";

const Dashboard = () => {
  const [user, setUser] = useState(undefined); // undefined = checking auth
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  // Check authentication on mount
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const token = localStorage.getItem("token");

      if (!storedUser || !token) {
        setUser(null);
      } else {
        setUser(storedUser);
      }
    } catch {
      setUser(null);
    }
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  // Fetch dashboard stats ONLY when user is authenticated
  useEffect(() => {
    if (!user) return; // avoid running before auth check

    const fetchStats = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const data = await getDashboardStats(token);

        if (!data || data.error) {
          setError(data?.error || "Failed to fetch dashboard stats.");
          return;
        }

        setStats([
          { title: "Projects", value: data.projects || 0 },
          { title: "Materials", value: data.materials || 0 },
          { title: "Suppliers", value: data.suppliers || 0 },
          { title: "Purchase Requests", value: data.purchaseRequests || 0 },
        ]);
      } catch (err) {
        console.error(err);
        setError(err.message || "Something went wrong while loading the dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  // While checking authentication
  if (user === undefined) return <Loading message="Checking authentication..." />;

  // If user === null, DashboardNavbar redirect will run in the background
  if (user === null) return null;

  return (
    <div className="dashboard-container fade-in">
      <div className="main-content">
        <DashboardNavbar user={user} setUser={setUser} />

        <main className="dashboard-main">
          <h1 className="dashboard-title slide-down">
            Welcome, {user?.name || "Guest"}!
          </h1>

          {loading && <Loading message="Loading dashboard..." />}
          {error && <ErrorNotification message={error} onClose={() => setError("")} />}

          {!loading && !error && stats.length > 0 && (
            <div className="dashboard-stats">
              {stats.map((stat, idx) => (
                <div key={idx} className="stat-card slide-up">
                  <p className="stat-title">{stat.title}</p>
                  <p className="stat-value">{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && stats.length === 0 && (
            <p className="info-text">No stats available.</p>
          )}

          <div className="dashboard-section slide-up">
            <h2>Recent Activity</h2>
            <p>This section can include charts, tables, or logs.</p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
