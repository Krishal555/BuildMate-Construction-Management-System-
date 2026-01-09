import React, { useEffect, useState } from "react";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getSuppliers } from "../../services/dashboardService.js";
import {
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  TagIcon,
  StarIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";

const Suppliers = () => {
  const [user, setUser] = useState(undefined);
  const [suppliers, setSuppliers] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({ status: "all", category: "all", topRated: false });
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  // Load user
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

  // Filter suppliers
  useEffect(() => {
    let filtered = suppliers;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.company?.toLowerCase().includes(q) ||
          s.phone?.toLowerCase().includes(q)
      );
    }

    if (filters.status !== "all") {
      filtered = filtered.filter((s) => s.status === filters.status);
    }

    if (filters.category !== "all") {
      filtered = filtered.filter((s) => s.category === filters.category);
    }

    if (filters.topRated) {
      filtered = filtered.filter((s) => s.rating >= 4);
    }

    setFilteredSuppliers(filtered);
  }, [suppliers, searchQuery, filters]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null)
    return <p className="text-center text-gray-400 mt-6">You are not authorized.</p>;

  const categories = Array.from(new Set(suppliers.map((s) => s.category))).filter(Boolean);

  return (
    <div className="min-h-screen bg-background text-foreground font-inter animate-fade-in">
      <main className="container mx-auto p-4 sm:p-6 lg:p-8 relative z-0">
        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-responsive-3xl font-bold">Suppliers</h1>
          <p className="text-gray-400 mt-2">
            Manage your construction material suppliers and partners
          </p>
        </header>

        {/* Stats */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="card flex-1 text-center">
            <div className="text-responsive-2xl font-bold text-blue-400">{suppliers.length}</div>
            <div className="text-sm text-gray-400">Total Suppliers</div>
          </div>
          <div className="card flex-1 text-center">
            <div className="text-responsive-2xl font-bold text-green-400">
              {suppliers.filter((s) => s.status === "active").length}
            </div>
            <div className="text-sm text-gray-400">Active Suppliers</div>
          </div>
          <div className="card flex-1 text-center">
            <div className="text-responsive-2xl font-bold text-yellow-400">
              {suppliers.filter((s) => s.rating >= 4).length}
            </div>
            <div className="text-sm text-gray-400">Top Rated</div>
          </div>
          <div className="card flex-1 text-center">
            <div className="text-responsive-2xl font-bold text-purple-400">
              {new Set(suppliers.map((s) => s.category)).size}
            </div>
            <div className="text-sm text-gray-400">Categories</div>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="       Search suppliers by name, email, company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 pl-10 pr-4 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 focus:ring focus:ring-yellow-400/30 outline-none text-sm transition"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              className="px-3 py-2 rounded-xl bg-[#1e2937]/60 border border-white/10 text-sm focus:border-yellow-400 outline-none"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>

            <select
              className="px-3 py-2 rounded-xl bg-[#1e2937]/60 border border-white/10 text-sm focus:border-yellow-400 outline-none"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={filters.topRated}
                onChange={(e) => setFilters({ ...filters, topRated: e.target.checked })}
                className="w-4 h-4 accent-yellow-400"
              />
              Top Rated
            </label>
          </div>
        </div>

        {/* Error */}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-400">Loading suppliers...</p>
            </div>
          </div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <h3 className="text-xl font-bold mb-2">No Suppliers Found</h3>
            <p>{searchQuery ? "Try adjusting your search terms." : "No suppliers available."}</p>
          </div>
        ) : (
          <div className="cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSuppliers.map((sup) => (
              <div
                key={sup._id}
                className="card group p-4 cursor-pointer hover:bg-card transition-colors"
                onClick={() => setSelectedSupplier(sup)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold group-hover:text-yellow-400 transition-colors">
                      {sup.name}
                    </h3>
                    <p className="text-sm text-gray-400">{sup.company || "Individual Supplier"}</p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      sup.status === "active"
                        ? "bg-green-500"
                        : sup.status === "inactive"
                        ? "bg-gray-500"
                        : "bg-yellow-500"
                    }`}
                  >
                    {sup.status || "Pending"}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-300">
                  <div className="flex items-center gap-2">
                    <EnvelopeIcon className="w-4 h-4 text-gray-500" />
                    <span>{sup.email || "No email"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <PhoneIcon className="w-4 h-4 text-gray-500" />
                    <span>{sup.phone || "No phone"}</span>
                  </div>
                  {sup.address && (
                    <div className="flex items-center gap-2">
                      <MapPinIcon className="w-4 h-4 text-gray-500" />
                      <span className="line-clamp-1">{sup.address}</span>
                    </div>
                  )}
                  {sup.category && (
                    <div className="flex items-center gap-2">
                      <TagIcon className="w-4 h-4 text-gray-500" />
                      <span>Category: {sup.category}</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-white/10">
                  {sup.rating && (
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`w-4 h-4 ${i < sup.rating ? "text-yellow-400" : "text-gray-600"}`}
                        />
                      ))}
                      <span className="text-xs text-gray-400 ml-1">({sup.rating})</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer summary */}
        {filteredSuppliers.length > 0 && (
          <div className="mt-8 pt-6 border-t border-white/10 text-gray-400 flex justify-between items-center">
            <div>
              Showing <span className="font-bold text-yellow-400">{filteredSuppliers.length}</span> of{" "}
              <span className="font-bold">{suppliers.length}</span> suppliers
            </div>
            <div>
              Active:{" "}
              <span className="font-bold text-green-400">
                {suppliers.filter((s) => s.status === "active").length}
              </span>
            </div>
          </div>
        )}
      </main>

      {/* Full-width Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4 overflow-auto">
          <div className="bg-[#1e2937] rounded-2xl shadow-2xl w-full max-w-6xl p-8 animate-fade-in-up relative">
            {/* Close button */}
            <button
              className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition text-3xl font-bold"
              onClick={() => setSelectedSupplier(null)}
            >
              <XMarkIcon className="w-8 h-8" />
            </button>

            <h2 className="text-3xl font-bold mb-6">{selectedSupplier.name}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8 text-gray-100">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <UserIcon className="w-8 h-8 text-blue-400" />
                  <div>
                    <p className="text-sm text-gray-400">Name</p>
                    <p className="text-lg font-semibold">{selectedSupplier.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <EnvelopeIcon className="w-8 h-8 text-green-400" />
                  <div>
                    <p className="text-sm text-gray-400">Email</p>
                    <p className="text-lg font-semibold">{selectedSupplier.email || "N/A"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <PhoneIcon className="w-8 h-8 text-yellow-400" />
                  <div>
                    <p className="text-sm text-gray-400">Phone</p>
                    <p className="text-lg font-semibold">{selectedSupplier.phone || "N/A"}</p>
                  </div>
                </div>

                {selectedSupplier.address && (
                  <div className="flex items-center gap-3">
                    <MapPinIcon className="w-8 h-8 text-purple-400" />
                    <div>
                      <p className="text-sm text-gray-400">Address</p>
                      <p className="text-lg font-semibold">{selectedSupplier.address}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {selectedSupplier.category && (
                  <div className="flex items-center gap-3">
                    <TagIcon className="w-8 h-8 text-pink-400" />
                    <div>
                      <p className="text-sm text-gray-400">Category</p>
                      <p className="text-lg font-semibold">{selectedSupplier.category}</p>
                    </div>
                  </div>
                )}

                {selectedSupplier.rating && (
                  <div className="flex items-center gap-3">
                    <StarIcon className="w-8 h-8 text-yellow-400" />
                    <div>
                      <p className="text-sm text-gray-400">Rating</p>
                      <p className="text-lg font-semibold">{selectedSupplier.rating} / 5</p>
                    </div>
                  </div>
                )}

                {/* Call & Message buttons */}
                <div className="flex flex-col sm:flex-row gap-4 mt-6">
                  <a
                    href={`tel:${selectedSupplier.phone}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-500 rounded-lg font-semibold transition text-center"
                  >
                    Call
                  </a>
                  <a
                    href={`mailto:${selectedSupplier.email}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold transition text-center"
                  >
                    Message
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-auto flex justify-center">
              <button
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl font-semibold transition"
                onClick={() => setSelectedSupplier(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
