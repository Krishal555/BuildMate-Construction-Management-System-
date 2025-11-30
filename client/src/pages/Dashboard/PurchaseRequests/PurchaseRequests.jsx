import React, { useEffect, useState } from "react";
import AppNavbar from "../../../components/navbar/AppNavbar.jsx";
import Loading from "../../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../../components/ui/notification/ErrorNotification.jsx";
import { getPurchaseRequests } from "../../../services/dashboardService.js";

const PurchaseRequests = () => {
  const [user, setUser] = useState(undefined);
  const [requests, setRequests] = useState([]);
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
      const data = await getPurchaseRequests(token);
      if (data.error) setError(data.error);
      else setRequests(data.purchaseRequests);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p className="text-red-500 text-center mt-10">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-inter">
      <main className="max-w-7xl mx-auto px-6 py-28">
        <h1 className="text-4xl font-extrabold mb-8">Purchase Requests</h1>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {loading ? (
          <Loading message="Loading purchase requests..." />
        ) : requests.length === 0 ? (
          <p className="text-gray-400 text-center mt-6">No requests found.</p>
        ) : (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {requests.map((req) => (
              <div key={req.id} className="bg-[#111827] p-6 rounded-xl shadow-card flex flex-col gap-2 items-center animate-fade-in">
                <h3 className="text-xl font-semibold mb-2">{req.title}</h3>
                <p className="text-gray-400 text-center">
                  <span className="font-medium">Material:</span> {req.material} <br />
                  <span className="font-medium">Quantity:</span> {req.quantity} <br />
                  <span className="font-medium">Status:</span> {req.status} <br />
                  <span className="font-medium">Requested by:</span> {req.requestedBy}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default PurchaseRequests;
