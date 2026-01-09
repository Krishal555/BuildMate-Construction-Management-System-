// src/pages/dashboard/PurchaseRequests.jsx
import React, { useEffect, useState } from "react";
import AppNavbar from "../../components/navbar/LandingNavbar.jsx";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import DashboardSidebar from "../../components/sidebar/DashboardSidebar.jsx";
import { getPurchaseRequests } from "../../services/dashboardService.js";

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

    const fetchRequests = async () => {
      setLoading(true);
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Authentication token is missing.");
        setLoading(false);
        return;
      }

      try {
        const data = await getPurchaseRequests(token);
        if (data.error) setError(data.error);
        else setRequests(data.purchaseRequests || []);
      } catch (err) {
        console.error(err);
        setError("Failed to fetch purchase requests.");
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [user]);

  if (user === undefined)
    return <Loading message="Checking authentication..." />;

  if (user === null)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <p className="text-red-500 text-xl font-medium">
          You are not authorized.
        </p>
      </div>
    );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-inter flex flex-col">
      
      <div className="flex flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        

        <main className="flex-1">
          <h1 className="text-4xl font-extrabold mb-8">Purchase Requests</h1>

          {/* Error notification */}
          {error && (
            <ErrorNotification message={error} onClose={() => setError("")} />
          )}

          {/* Loading state */}
          {loading ? (
            <Loading message="Loading purchase requests..." />
          ) : requests.length === 0 ? (
            <p className="text-gray-400 text-center mt-6 text-lg">
              No purchase requests found.
            </p>
          ) : (
            <div className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
              {requests.map((req) => (
                <div
                  key={req._id}
                  className="bg-[var(--card-bg)] border border-[var(--border-color)] p-6 rounded-xl shadow-card flex flex-col gap-3 items-center animate-fade-up transition-transform duration-300 hover:scale-102"
                >
                  <h3 className="text-xl font-semibold text-white text-center">
                    {req.projectId?.title || "No Project"}
                  </h3>
                  <p className="text-gray-300 text-center text-sm space-y-1">
                    <span>
                      <span className="font-medium">Supplier:</span>{" "}
                      {req.supplierId?.name || "N/A"}
                    </span>
                    <br />
                    <span>
                      <span className="font-medium">Requested by:</span>{" "}
                      {req.requesterId?.name || "N/A"}
                    </span>
                    <br />
                    <span>
                      <span className="font-medium">Material:</span>{" "}
                      {req.material || "N/A"}
                    </span>
                    <br />
                    <span>
                      <span className="font-medium">Quantity:</span>{" "}
                      {req.quantity || "N/A"}
                    </span>
                    <br />
                    <span>
                      <span className="font-medium">Status:</span>{" "}
                      <span
                        className={`${
                          req.status === "Approved"
                            ? "text-green-400"
                            : req.status === "Rejected"
                            ? "text-red-400"
                            : "text-yellow-400"
                        } font-semibold`}
                      >
                        {req.status || "Pending"}
                      </span>
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default PurchaseRequests;
