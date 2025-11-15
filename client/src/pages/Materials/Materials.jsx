// src/pages/Materials/Materials.jsx
import React, { useEffect, useState } from "react";
import DashboardNavbar from "../../components/navbar/DashboardNavbar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getMaterials } from "../../services/dashboardService.js";
import "../../styles/materials.css";

const Materials = () => {
  const [user, setUser] = useState(undefined);
  const [materials, setMaterials] = useState([]);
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
      const data = await getMaterials(token);
      if (data.error) setError(data.error);
      else setMaterials(data.materials);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p>You are not authorized.</p>;

  return (
    <div className="materials-container fade-in">
      <DashboardNavbar user={user} setUser={setUser} />
      <main className="materials-main">
        <h1 className="materials-title">Materials</h1>

        {loading && <Loading message="Loading materials..." />}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {!loading && !error && materials.length === 0 && <p className="info-text">No materials found.</p>}

        <div className="materials-grid">
          {materials.map((mat) => (
            <div key={mat.id} className="material-card">
              <h3 className="material-name">{mat.name}</h3>
              <p className="material-details">
                Quantity: {mat.quantity}<br/>
                Unit: {mat.unit}<br/>
                Supplier: {mat.supplierName || "N/A"}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Materials;
