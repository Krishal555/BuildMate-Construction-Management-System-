// src/pages/Suppliers/Suppliers.jsx
import React, { useEffect, useState } from "react";
import DashboardNavbar from "../../components/navbar/DashboardNavbar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getSuppliers } from "../../services/dashboardService.js";
import "../../styles/suppliers.css";

const Suppliers = () => {
  const [user, setUser] = useState(undefined);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser) setUser(null);
    else setUser(storedUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      setLoading(true);
      const token = localStorage.getItem("token");
      const data = await getSuppliers(token);
      if (data.error) setError(data.error);
      else setSuppliers(data.suppliers);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p>You are not authorized.</p>;

  return (
    <div className="suppliers-container fade-in">
      <DashboardNavbar user={user} setUser={setUser} />
      <main className="suppliers-main">
        <h1 className="suppliers-title">Suppliers</h1>

        {loading && <Loading message="Loading suppliers..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {!loading && !error && suppliers.length === 0 && <p className="info-text">No suppliers found.</p>}

        <div className="suppliers-grid">
          {suppliers.map((sup) => (
            <div key={sup.id} className="supplier-card">
              <h3 className="supplier-name">{sup.name}</h3>
              <p className="supplier-details">
                Contact: {sup.contact || "N/A"}<br/>
                Email: {sup.email || "N/A"}<br/>
                Address: {sup.address || "N/A"}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Suppliers;
