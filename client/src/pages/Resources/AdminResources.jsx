import React, { useEffect, useState, useCallback, useContext } from "react";
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../services/resourceService.js";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { FaShieldAlt, FaBuilding, FaCube, FaTruck, FaPlus, FaEdit, FaTrash, FaTimes, FaLayerGroup, FaSearch } from "react-icons/fa";
import { AuthContext } from "../../context/AuthContext.jsx";

const AdminResources = () => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("companies");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ name: "", unit: "" });
  const [searchQuery, setSearchQuery] = useState("");

  const getFilteredData = () => {
    let data = [];
    if (activeTab === "companies") data = companies;
    else if (activeTab === "materials") data = materials;
    else if (activeTab === "suppliers") data = suppliers;

    if (!searchQuery) return data;
    return data.filter(item =>
      item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.unit?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const filteredData = getFilteredData();

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [companiesRes, materialsRes, suppliersRes] = await Promise.all([
        getCompanies(token),
        getMaterials(token),
        getSuppliers(token),
      ]);
      setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);
      setMaterials(Array.isArray(materialsRes.data) ? materialsRes.data : []);
      setSuppliers(Array.isArray(suppliersRes.data) ? suppliersRes.data : []);
    } catch (err) { setError("Failed to load admin data."); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const name = formData.name.trim();
      if (!name) return setError("Name is required.");

      if (activeTab === "companies") {
        if (editingItem) await updateCompany(editingItem._id, { name }, token);
        else await createCompany({ name }, token);
      } else if (activeTab === "materials") {
        const unit = formData.unit.trim();
        if (editingItem) await updateMaterial(editingItem._id, { name, unit }, token);
        else await createMaterial({ name, unit }, token);
      } else if (activeTab === "suppliers") {
        if (editingItem) await updateSupplier(editingItem._id, { name }, token);
        else await createSupplier({ name }, token);
      }

      setIsModalOpen(false);
      setEditingItem(null);
      setFormData({ name: "", unit: "" });
      fetchData();
    } catch (err) { setError(`Failed to save ${getSingular(activeTab)}.`); }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({ name: item.name, unit: item.unit || "" });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Are you sure you want to delete this ${getSingular(activeTab)}?`)) return;
    try {
      if (activeTab === "companies") await deleteCompany(id, token);
      else if (activeTab === "materials") await deleteMaterial(id, token);
      else if (activeTab === "suppliers") await deleteSupplier(id, token);
      fetchData();
    } catch { setError(`Failed to delete ${getSingular(activeTab)}.`); }
  };

  // Removed getActiveData since filteredData is now used directly

  const getSingular = (tab) => {
    const map = { companies: "Company", materials: "Material", suppliers: "Supplier" };
    return map[tab] || "Item";
  };

  const getTabIcon = (tab) => {
    switch (tab) {
      case "companies": return <FaBuilding />;
      case "materials": return <FaCube />;
      case "suppliers": return <FaTruck />;
      default: return <FaLayerGroup />;
    }
  };

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;
  if (loading) return <Loading message="Loading data..." />;

  return (
    <div className="animate-fade-in">
      <main className="max-w-7xl mx-auto py-4">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                Admin Center
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-base md:text-lg">Manage construction entities and resources</p>
            </div>
            <div className="bg-primary/5 px-5 py-3 rounded-2xl border border-primary/10 flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
              <FaShieldAlt className="text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Administrator Control</span>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-3 md:gap-4 mb-8">
            {["companies", "materials", "suppliers"].map(tab => (
              <button
                key={tab}
                className={`flex-1 sm:flex-none px-4 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-bold text-[10px] sm:text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${activeTab === tab
                  ? "bg-primary text-white shadow-xl shadow-primary/20 border border-primary"
                  : "bg-white/5 text-foreground-muted border border-white/5 hover:bg-white/10"
                  }`}
                onClick={() => setActiveTab(tab)}
              >
                {getTabIcon(tab)}
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-10">
            <div className="flex-1 relative">
              {!searchQuery && (
                <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" />
              )}
              <input
                type="text"
                placeholder={`Search ${activeTab}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full ${!searchQuery ? 'pl-12' : 'pl-6'} pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm`}
              />
            </div>
            <button
              onClick={() => { setEditingItem(null); setFormData({ name: "" }); setIsModalOpen(true); }}
              className="btn btn-primary px-8 py-4 text-sm font-bold shadow-xl flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FaPlus /> Add {getSingular(activeTab)}
            </button>
          </div>
        </header>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {/* Data Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in text-left">
          {filteredData.length === 0 ? (
            <div className="col-span-full py-20 card border-dashed border-white/10 text-center bg-white/[0.01]">
              <p className="text-5xl mb-4 opacity-10">🗂️</p>
              <p className="text-lg font-bold text-foreground-muted italic">No records found</p>
            </div>
          ) : (
            filteredData.map(item => (
              <div key={item._id} className="card p-6 border-white/5 hover:border-primary/40 group transition-all bg-neutral-950/40 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-primary border border-white/10 group-hover:bg-primary/20 transition-all shadow-inner">
                    {getTabIcon(activeTab)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold leading-none">{item.name}</h3>
                    <p className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mt-2">ID: {item._id.slice(-6).toUpperCase()}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-3 text-primary hover:bg-white/10 rounded-xl transition-all" onClick={() => handleEdit(item)}><FaEdit /></button>
                  <button className="p-3 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all" onClick={() => handleDelete(item._id)}><FaTrash /></button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[5000] bg-background/80 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card w-full max-w-md rounded-3xl border border-white/10 shadow-2xl animate-scale-in bg-neutral-900">
              <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div>
                  <h2 className="text-2xl font-bold uppercase tracking-tight">{editingItem ? "Edit Record" : "Add Record"}</h2>
                  <p className="text-xs font-bold text-foreground-muted uppercase tracking-widest mt-1">{getSingular(activeTab)} Management</p>
                </div>
                <button className="p-3 text-foreground-muted hover:text-white hover:bg-white/10 rounded-xl transition-all" onClick={() => setIsModalOpen(false)}><FaTimes /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Entity Name</label>
                    <input
                      type="text"
                      placeholder={`${getSingular(activeTab).toUpperCase()} NAME`}
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm placeholder:text-gray-700"
                      required
                    />
                  </div>
                  {activeTab === "materials" && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Standard Unit</label>
                      <input
                        type="text"
                        placeholder="e.g. m3, kg, truckload"
                        value={formData.unit}
                        onChange={e => setFormData({ ...formData, unit: e.target.value })}
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm placeholder:text-gray-700"
                        required
                      />
                    </div>
                  )}
                </div>
                <div className="flex gap-4 pt-4">
                  <button type="button" onClick={() => { setIsModalOpen(false); setEditingItem(null); setFormData({ name: "", unit: "" }); }} className="btn btn-secondary flex-1 py-4 uppercase font-bold text-xs tracking-widest">Cancel</button>
                  <button type="submit" className="btn btn-primary flex-1 py-4 uppercase font-bold text-xs tracking-widest shadow-xl shadow-primary/20">{editingItem ? "Update" : "Add Record"}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminResources;
