import React, { useEffect, useState } from "react";
import Loading from "../../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../../components/ui/notification/ErrorNotification.jsx";
import { getSuppliers } from "../../../services/dashboardService.js";

const Suppliers = () => {
  const [user, setUser] = useState(undefined);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load user from localStorage
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser || null);
  }, []);

  // Fetch suppliers
  useEffect(() => {
    if (!user) return;

    const fetchSuppliers = async () => {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("token");

      try {
        const data = await getSuppliers(token);

        if (data.error) {
          setError(data.error);
          setSuppliers([]);
        } else if (Array.isArray(data)) {
          setSuppliers(data);
        } else if (Array.isArray(data.suppliers)) {
          setSuppliers(data.suppliers);
        } else {
          setSuppliers([]);
        }
      } catch (err) {
        console.error("Fetching suppliers failed:", err);
        setError("Failed to fetch suppliers");
        setSuppliers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSuppliers();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p className="text-red-500 text-center mt-10">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-background text-foreground font-inter">
      <main className="max-w-7xl mx-auto px-6 py-28">
        <h1 className="text-4xl font-extrabold mb-8 text-center">Suppliers</h1>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {loading ? (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-44 bg-cardBg rounded-xl animate-pulse shadow-card" />
            ))}
          </div>
        ) : suppliers.length === 0 ? (
          <p className="text-gray-400 text-center mt-6">No suppliers found.</p>
        ) : (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
            {suppliers.map((sup) => (
              <div
                key={sup._id}
                className="bg-cardBg p-6 rounded-xl shadow-card flex flex-col gap-3 items-center text-center animate-fadeIn hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition"
              >
                <h3 className="text-xl font-semibold">{sup.name}</h3>
                <p className="text-gray-400 text-sm">
                  <span className="font-medium">Role:</span> {sup.role || "Supplier"} <br />
                  <span className="font-medium">Email:</span> {sup.email || "N/A"} <br />
                  <span className="font-medium">Phone:</span> {sup.phone || "N/A"} <br />
                  <span className="font-medium">Company:</span> {sup.company || "N/A"} <br />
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
