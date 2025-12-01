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

  // Check user authentication
  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      setUser(storedUser || null);
    } catch (err) {
      console.error("Error parsing user from localStorage:", err);
      setUser(null);
    }
  }, []);

  // Fetch purchase requests
  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Authentication token missing");
        setLoading(false);
        return;
      }

      const data = await getPurchaseRequests(token);
      if (data.error) setError(data.error);
      else setRequests(data.purchaseRequests || []);
      setLoading(false);
    };

    fetchData();
  }, [user]);

  if (user === undefined)
    return <Loading message="Checking authentication..." />;
  if (user === null)
    return (
      <p className="text-red-500 text-center mt-10">
        You are not authorized.
      </p>
    );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-inter">
      <AppNavbar user={user} setUser={setUser} />
      <main className="max-w-7xl mx-auto px-6 py-28">
        <h1 className="text-4xl font-extrabold mb-8">Purchase Requests</h1>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {loading ? (
          <Loading message="Loading purchase requests..." />
        ) : requests.length === 0 ? (
          <p className="text-gray-400 text-center mt-6">No requests found.</p>
        ) : (
          <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
            {requests.map((req) => (
              <div
                key={req._id}
                className="bg-[#111827] p-6 rounded-xl shadow-card flex flex-col gap-2 items-center animate-fade-in"
              >
                <h3 className="text-xl font-semibold mb-2">
                  {req.projectId?.title || "No Project"}
                </h3>
                <p className="text-gray-400 text-center">
                  <span className="font-medium">Supplier:</span>{" "}
                  {req.supplierId?.name || "N/A"} <br />
                  <span className="font-medium">Requested by:</span>{" "}
                  {req.requesterId?.name || "N/A"} <br />
                  <span className="font-medium">Material:</span>{" "}
                  {req.material || "N/A"} <br />
                  <span className="font-medium">Quantity:</span>{" "}
                  {req.quantity || "N/A"} <br />
                  <span className="font-medium">Status:</span>{" "}
                  {req.status || "Pending"}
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
