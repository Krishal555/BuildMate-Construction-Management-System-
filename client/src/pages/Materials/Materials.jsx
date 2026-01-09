import React, { useEffect, useState, useCallback } from "react";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from "../../services/materialService.js";

const Materials = () => {
  const [user, setUser] = useState(undefined);
  const [materials, setMaterials] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [opLoading, setOpLoading] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [globalError, setGlobalError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    unit: "",
    quantity: 0,
    supplierName: "",
    category: "",
    unitPrice: 0,
    minStock: 0,
    maxStock: 0,
    location: "",
    notes: "",
  });

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    lowStock: 0,
    outOfStock: 0,
    totalValue: 0,
  });

  const units = ["kg", "liters", "pieces", "meters", "tons", "bags", "boxes"];
  const categories = [
    "Structural",
    "Finishing",
    "Electrical",
    "Plumbing",
    "Hardware",
    "Safety",
    "Tools",
    "Other",
  ];

  // Load user
  useEffect(() => {
    const stored = localStorage.getItem("user");
    setUser(stored ? JSON.parse(stored) : null);
  }, []);

  // Fetch materials
  const fetchMaterials = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setGlobalError("");
    try {
      const token = localStorage.getItem("token");
      const data = await getMaterials(token);
      if (data?.error) setGlobalError(data.error);
      else {
        const materialsArray = Array.isArray(data.materials) ? data.materials : [];
        setMaterials(materialsArray);

        // Calculate stats
        let lowStock = 0;
        let outOfStock = 0;
        let totalValue = 0;

        materialsArray.forEach((mat) => {
          const stock = mat.quantity || 0;
          const min = mat.minStock || 10;
          const price = mat.unitPrice || 0;

          if (stock === 0) outOfStock++;
          else if (stock <= min) lowStock++;

          totalValue += stock * price;
        });

        setStats({
          total: materialsArray.length,
          lowStock,
          outOfStock,
          totalValue,
        });
      }
    } catch (err) {
      setGlobalError(err?.message || "Failed to fetch materials.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMaterials();
  }, [user, fetchMaterials]);

  // Filter and sort materials
  useEffect(() => {
    let filtered = [...materials];
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (mat) =>
          mat.name?.toLowerCase().includes(query) ||
          mat.code?.toLowerCase().includes(query) ||
          mat.category?.toLowerCase().includes(query) ||
          mat.supplierName?.toLowerCase().includes(query)
      );
    }

    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "quantity":
          aVal = a.quantity || 0;
          bVal = b.quantity || 0;
          break;
        case "value":
          aVal = (a.quantity || 0) * (a.unitPrice || 0);
          bVal = (b.quantity || 0) * (b.unitPrice || 0);
          break;
        case "category":
          aVal = a.category || "";
          bVal = b.category || "";
          break;
        default:
          aVal = a.name?.toLowerCase() || "";
          bVal = b.name?.toLowerCase() || "";
      }

      if (sortOrder === "asc") return aVal > bVal ? 1 : -1;
      else return aVal < bVal ? 1 : -1;
    });

    setFilteredMaterials(filtered);
  }, [materials, searchQuery, sortBy, sortOrder]);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setOpLoading(true);
    setNotification({ message: "", type: "" });

    if (!formData.name.trim()) {
      setNotification({ message: "Material name is required", type: "error" });
      setOpLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      let data;

      if (editingMaterial?._id) {
        data = await updateMaterial(token, editingMaterial._id, formData);
        if (data?.error) setNotification({ message: data.error, type: "error" });
        else {
          setNotification({ message: "Material updated successfully!", type: "success" });
          await fetchMaterials();
          setShowForm(false);
          setEditingMaterial(null);
          resetForm();
        }
      } else {
        data = await createMaterial(token, formData);
        if (data?.error) setNotification({ message: data.error, type: "error" });
        else {
          setNotification({ message: "Material added successfully!", type: "success" });
          await fetchMaterials();
          setShowForm(false);
          resetForm();
        }
      }
    } catch (err) {
      setNotification({ message: err?.message || "Operation failed.", type: "error" });
    } finally {
      setOpLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) return;
    setOpLoading(true);
    setNotification({ message: "", type: "" });

    try {
      const token = localStorage.getItem("token");
      const data = await deleteMaterial(token, id);
      if (data?.error) setNotification({ message: data.error, type: "error" });
      else {
        setNotification({ message: "Material deleted successfully", type: "success" });
        await fetchMaterials();
      }
    } catch (err) {
      setNotification({ message: err?.message || "Failed to delete material.", type: "error" });
    } finally {
      setOpLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      code: "",
      unit: "",
      quantity: 0,
      supplierName: "",
      category: "",
      unitPrice: 0,
      minStock: 10,
      maxStock: 100,
      location: "",
      notes: "",
    });
    setEditingMaterial(null);
  };

  const handleEdit = (material) => {
    setEditingMaterial(material);
    setFormData({ ...material });
    setShowForm(true);
  };

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(amount);

  const getStockStatus = (quantity, minStock) => {
    if (quantity === 0) return { label: "Out of Stock", color: "bg-red-500" };
    if (quantity <= minStock) return { label: "Low Stock", color: "bg-yellow-500" };
    return { label: "In Stock", color: "bg-green-500" };
  };

  // Disable body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = showForm ? "hidden" : "auto";
  }, [showForm]);

  // Auto dismiss notifications
  useEffect(() => {
    if (notification.message) {
      const timer = setTimeout(() => setNotification({ message: "", type: "" }), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  if (user === undefined) return <Loading message="Checking authentication..." />;
  if (user === null) return <p className="text-center text-gray-400 mt-6">You are not authorized.</p>;

  return (
    <div className="min-h-screen bg-background text-foreground font-inter animate-fade-in">
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-responsive-3xl font-bold text-center lg:text-left">Materials Inventory</h1>
              <p className="text-gray-400 mt-2 text-center lg:text-left">Manage construction materials and track stock levels</p>
            </div>
            <button
              className="btn-accent flex items-center justify-center gap-2"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              disabled={opLoading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Material
            </button>
          </div>

          {/* Stats */}
          <div className="cards mb-6 grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="card">
              <div className="text-responsive-2xl font-bold text-blue-400">{stats.total}</div>
              <div className="text-sm text-gray-400">Total Materials</div>
            </div>
            <div className="card">
              <div className="text-responsive-2xl font-bold text-yellow-400">{stats.lowStock}</div>
              <div className="text-sm text-gray-400">Low Stock</div>
            </div>
            <div className="card">
              <div className="text-responsive-2xl font-bold text-red-400">{stats.outOfStock}</div>
              <div className="text-sm text-gray-400">Out of Stock</div>
            </div>
            <div className="card">
              <div className="text-responsive-2xl font-bold text-green-400">{formatCurrency(stats.totalValue)}</div>
              <div className="text-sm text-gray-400">Total Value</div>
            </div>
          </div>

          {/* Filters */}
          <div className="card mb-6 p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-300 mb-2">Search Materials</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, code, category..."
                  className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 focus:shadow-lg outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                >
                  <option value="name">Name</option>
                  <option value="quantity">Quantity</option>
                  <option value="value">Total Value</option>
                  <option value="category">Category</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Order</label>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* Notifications */}
        {globalError && <ErrorNotification message={globalError} onClose={() => setGlobalError("")} />}
        {notification.message && notification.type === "success" && (
          <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
        )}
        {notification.message && notification.type === "error" && (
          <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
        )}

        {/* Modal */}
        {showForm && (
          <div className="modal-overlay fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
            <div className="modal-content animate-slide-in-bounce bg-card rounded-2xl w-full max-w-2xl p-6 shadow-xl">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">{editingMaterial ? "Edit Material" : "Add New Material"}</h2>
                <button
                  className="text-xl text-gray-400 hover:text-white transition"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Material Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Material Code</label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    >
                      <option value="">Select Category</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Unit</label>
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    >
                      <option value="">Select Unit</option>
                      {units.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Quantity</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.quantity}
                      onChange={(e) =>
                        setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Unit Price (NPR)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.unitPrice}
                      onChange={(e) =>
                        setFormData({ ...formData, unitPrice: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Supplier Name</label>
                    <input
                      type="text"
                      value={formData.supplierName}
                      onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-300">Location</label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-gray-300">Notes</label>
                    <textarea
                      rows="2"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      className="w-full px-4 py-3 bg-[#1e2937]/60 border border-white/10 rounded-xl focus:border-yellow-400 outline-none transition"
                    ></textarea>
                  </div>
                </div>

                <div className="flex justify-end gap-4 mt-4">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setShowForm(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-accent" disabled={opLoading}>
                    {opLoading ? "Saving..." : editingMaterial ? "Update" : "Add"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Material Grid */}
        {loading ? (
          <Loading message="Loading materials..." />
        ) : filteredMaterials.length === 0 ? (
          <p className="text-center text-gray-400 mt-8">No materials found.</p>
        ) : (
          <div className="cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredMaterials.map((mat) => {
              const stock = getStockStatus(mat.quantity || 0, mat.minStock || 10);
              return (
                <div key={mat._id} className="card group p-4 bg-[#111827]/60 rounded-2xl hover:shadow-2xl hover:-translate-y-1 transition-transform duration-300">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{mat.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold text-white ${stock.color}`}>
                      {stock.label}
                    </span>
                  </div>
                  <p className="text-gray-400 text-sm mb-1">Code: {mat.code || "-"}</p>
                  <p className="text-gray-400 text-sm mb-1">Category: {mat.category || "-"}</p>
                  <p className="text-gray-400 text-sm mb-1">
                    Quantity: {mat.quantity} {mat.unit || ""}
                  </p>
                  <p className="text-gray-400 text-sm mb-1">Unit Price: {formatCurrency(mat.unitPrice || 0)}</p>
                  <p className="text-gray-400 text-sm mb-2">Supplier: {mat.supplierName || "-"}</p>
                  <div className="flex justify-end gap-2">
                    <button
                      className="text-yellow-400 hover:text-yellow-300 transition"
                      onClick={() => handleEdit(mat)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-red-500 hover:text-red-400 transition"
                      onClick={() => handleDelete(mat._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default Materials;
