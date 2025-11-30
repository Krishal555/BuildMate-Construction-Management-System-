import React, { useEffect, useState } from "react";
import AppNavbar from "../../../components/navbar/AppNavbar.jsx";
import Loading from "../../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../../components/ui/notification/ErrorNotification.jsx";
import { getSuppliers } from "../../../services/dashboardService.js";

const Suppliers = () => {
  const [user, setUser] = useState(undefined);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser || null);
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
  if (user === null) return <p className="text-red-500 text-center mt-10">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-inter">
      <main className="max-w-7xl mx-auto px-6 py-28">
        <h1 className="text-4xl font-extrabold mb-8">Suppliers</h1>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {loading ? (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-40 bg-[#1f2937] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : suppliers.length === 0 ? (
          <p className="text-gray-400 text-center mt-6">No suppliers found.</p>
        ) : (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {suppliers.map((sup) => (
              <div key={sup.id} className="bg-[#111827] p-6 rounded-xl shadow-card flex flex-col gap-2 items-center animate-fade-in">
                <h3 className="text-xl font-semibold mb-2">{sup.name}</h3>
                <p className="text-gray-400 text-center">
                  <span className="font-medium">Contact:</span> {sup.contact || "N/A"} <br />
                  <span className="font-medium">Email:</span> {sup.email || "N/A"} <br />
                  <span className="font-medium">Address:</span> {sup.address || "N/A"}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Suppliers;
