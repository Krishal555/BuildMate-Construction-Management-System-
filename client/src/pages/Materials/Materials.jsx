import React, { useEffect, useState, useCallback, useContext } from "react";
import { FaPlus, FaBoxOpen, FaShoppingCart, FaTags, FaFilter, FaSearch, FaChevronDown, FaEdit, FaTrash, FaCalendarAlt, FaLayerGroup, FaTimes, FaClock } from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  getProjects,
  getSuppliers,
  getMaterials,
  getProjectMaterials,
  addMaterialToProject,
  updateProjectMaterial,
  removeMaterialFromProject,
  getPurchaseRequests
} from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { Package } from "lucide-react";

import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";

const Materials = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [opLoading, setOpLoading] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");



  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [formData, setFormData] = useState({
    materialId: "",
    supplierId: "",
    quantity: 1,
    unitPrice: 0,
    deliveryDate: "",
    notes: "",
  });

  const [materialCatalog, setMaterialCatalog] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [stats, setStats] = useState({ total: 0, totalValue: 0, byCategory: {} });



  const fetchInitialData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const projectsData = await getProjects(token);
      setProjects(Array.isArray(projectsData.projects) ? projectsData.projects : (Array.isArray(projectsData) ? projectsData : []));

      const suppliersData = await getSuppliers(token);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : (suppliersData.data || []));

      const materialsData = await getMaterials(token);
      setMaterialCatalog(Array.isArray(materialsData) ? materialsData : (materialsData.data || materialsData.materials || []));
    } catch (err) {
      setNotification({ message: "Error fetching data.", type: "error" });
    } finally { setLoading(false); }
  }, [user]);

  const fetchProjectMaterials = useCallback(async (projectId) => {
    if (!projectId) return;
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const [data, reqsData] = await Promise.all([
        getProjectMaterials(token, projectId),
        getPurchaseRequests(token)
      ]);

      const materialsArray = Array.isArray(data) ? data : [];
      setMaterials(materialsArray);

      // Filter requests for THIS project that are not already synced
      const rArr = Array.isArray(reqsData) ? reqsData : (reqsData.purchaseRequests || []);
      const relevantRequests = rArr.filter(r => {
        const pId = r.projectId?._id || r.projectId;
        const alreadyInProject = materialsArray.some(m => m.purchaseRequestId?.toString() === r._id.toString());
        const isProjectMatch = String(pId) === String(projectId);

        if (!isProjectMatch || alreadyInProject) return false;

        // Role-based visibility
        if (user.role === 'admin') return true;
        const sId = r.supplierId?._id || r.supplierId;
        const rId = r.requesterId?._id || r.requesterId;
        return String(sId) === String(user._id) || String(rId) === String(user._id);
      });
      setPurchaseRequests(relevantRequests);

      let totalValue = 0;
      const byCategory = {};
      materialsArray.forEach((item) => {
        const material = item.material || {};
        const quantity = item.quantity || 0;
        const price = item.unitPrice || 0;
        const category = material.category || "Uncategorized";
        totalValue += quantity * price;
        if (!byCategory[category]) byCategory[category] = { count: 0, value: 0 };
        byCategory[category].count += 1;
        byCategory[category].value += quantity * price;
      });
      setStats({ total: materialsArray.length, totalValue, byCategory });
    } catch (err) {
      setNotification({ message: "Error fetching materials.", type: "error" });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchInitialData(); }, [user, fetchInitialData]);

  useEffect(() => {
    if (projectId) {
      const proj = projects.find(p => p._id === projectId);
      if (proj) setSelectedProject(proj);
    }
  }, [projectId, projects]);

  useEffect(() => {
    if (selectedProject) fetchProjectMaterials(selectedProject._id);
    else {
      setMaterials([]);
      setStats({ total: 0, totalValue: 0, byCategory: {} });
    }
  }, [selectedProject, fetchProjectMaterials]);

  useEffect(() => {
    let filtered = [...materials];
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item => {
        const material = item.material || {};
        const supplier = item.supplier || {};
        return (material.name || "").toLowerCase().includes(query) || (supplier.name || "").toLowerCase().includes(query) || (material.category || "").toLowerCase().includes(query);
      });
    }
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "quantity": aVal = a.quantity || 0; bVal = b.quantity || 0; break;
        case "value": aVal = (a.quantity || 0) * (a.unitPrice || 0); bVal = (b.quantity || 0) * (b.unitPrice || 0); break;
        case "category": aVal = a.material?.category?.toLowerCase() || ""; bVal = b.material?.category?.toLowerCase() || ""; break;
        default: aVal = a.material?.name?.toLowerCase() || ""; bVal = b.material?.name?.toLowerCase() || "";
      }
      return sortOrder === "asc" ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });
    setFilteredMaterials(filtered);
  }, [materials, searchQuery, sortBy, sortOrder]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject) return;
    setOpLoading(true);
    try {
      const token = localStorage.getItem("token");
      let res;
      if (editingMaterial?._id) res = await updateProjectMaterial(token, selectedProject._id, editingMaterial._id, formData);
      else res = await addMaterialToProject(token, selectedProject._id, formData);

      if (res?.error) setNotification({ message: res.error, type: "error" });
      else {
        setNotification({ message: "Success", type: "success" });
        await fetchProjectMaterials(selectedProject._id);
        setShowForm(false);
        resetForm();
      }
    } catch (err) { setNotification({ message: "Failed", type: "error" }); }
    finally { setOpLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!selectedProject || !window.confirm("Delete this material?")) return;
    setOpLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await removeMaterialFromProject(token, selectedProject._id, id);
      if (res?.error) setNotification({ message: res.error, type: "error" });
      else {
        setNotification({ message: "Deleted", type: "success" });
        await fetchProjectMaterials(selectedProject._id);
      }
    } catch (err) { setNotification({ message: "Error", type: "error" }); }
    finally { setOpLoading(false); }
  };





  const resetForm = () => {
    setFormData({ materialId: "", supplierId: "", quantity: 1, unitPrice: 0, deliveryDate: "", notes: "", purchaseRequestId: "" });
    setEditingMaterial(null);
  };

  const handleEdit = (item) => {
    setEditingMaterial(item);
    setFormData({
      materialId: item.material?._id || "",
      supplierId: item.supplier?._id || "",
      quantity: item.quantity || 1,
      unitPrice: item.unitPrice || 0,
      deliveryDate: (item.purchasedAt || item.deliveryDate) ? new Date(item.purchasedAt || item.deliveryDate).toISOString().split("T")[0] : "",
      notes: item.notes || "",
      purchaseRequestId: item.purchaseRequestId || ""
    });
    setShowForm(true);
  };

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(amount || 0);

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;

  const isClient = selectedProject?.client?._id === user?._id || selectedProject?.client === user?._id;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
      <main className="max-w-7xl mx-auto py-4">


        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-10">
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                {isClient ? "Resource Oversight" : "Materials"}
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-base md:text-lg">
                {isClient ? "Strategic monitoring of project inventory and resource allocation" : "Manage project materials and inventory"}
              </p>
            </div>
            {!isClient && (
              <button
                disabled={!selectedProject}
                className="btn btn-primary px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base shadow-xl shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 w-full sm:w-auto"
                onClick={() => { resetForm(); setShowForm(true); }}
              >
                <FaPlus /> Add Material
              </button>
            )}
          </div>

          {!projectId && (
            <div className="card p-6 md:p-8 bg-foreground/5 border border-border shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 group hover:border-primary/20 transition-all">
              <div className="flex-1">
                <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-2 ml-1">Current Project</p>
                <div className="relative">
                  <select
                    value={selectedProject?._id || ""}
                    onChange={(e) => setSelectedProject(projects.find(p => p._id === e.target.value) || null)}
                    className="w-full font-bold text-sm"
                  >
                    <option value="" className="bg-gray-950">Select project to list materials</option>
                    {projects.map(p => <option key={p._id} value={p._id} className="bg-gray-950">{p.title || p.name}</option>)}
                  </select>
                </div>
              </div>
              {selectedProject && (
                <div className="grid grid-cols-2 gap-4 md:w-auto">
                  <div className="bg-primary/5 px-4 md:px-6 py-3 md:py-4 rounded-2xl border border-primary/10 text-center">
                    <p className="text-[8px] md:text-[10px] font-bold text-primary/70 uppercase tracking-widest mb-1">Status</p>
                    <p className="font-bold text-[10px] md:text-xs uppercase">{selectedProject.status || "Active"}</p>
                  </div>
                  <div className="bg-foreground/5 px-4 md:px-6 py-3 md:py-4 rounded-2xl border border-border text-center">
                    <p className="text-[8px] md:text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-1">Budget</p>
                    <p className="font-bold text-[10px] md:text-xs truncate">{formatCurrency(selectedProject.budget)}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {selectedProject && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
                <StatCard label="Total Items" value={stats.total} icon={<FaBoxOpen />} color="text-primary" bg="bg-primary/5" />
              </div>
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
                <StatCard label="Total Value" value={formatCurrency(stats.totalValue)} icon={<FaShoppingCart />} color="text-emerald-500" bg="bg-emerald-500/5" />
              </div>
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400 fill-mode-both">
                <StatCard label="Categories" value={Object.keys(stats.byCategory).length} icon={<FaLayerGroup />} color="text-blue-500" bg="bg-blue-500/5" />
              </div>
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both">
                <StatCard label="Active Suppliers" value={suppliers.length} icon={<FaTags />} color="text-amber-500" bg="bg-amber-500/5" />
              </div>
            </div>
          )}

        </header>

        {selectedProject && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1 relative">
                {!searchQuery && (
                  <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" />
                )}
                <input
                  type="text"
                  placeholder="Search materials, suppliers, or categories..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full ${!searchQuery ? 'pl-12' : 'pl-6'} pr-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm`}
                />
              </div>
              <div className="flex gap-4">
                <div className="relative bg-foreground/5 rounded-2xl border border-border px-4 flex items-center gap-3">
                  <FaFilter className="text-gray-600" />
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-transparent border-none focus:ring-0 text-xs font-bold uppercase tracking-widest outline-none">
                    <option value="name" className="bg-gray-950">Sort by Name</option>
                    <option value="quantity" className="bg-gray-950">Sort by Quantity</option>
                    <option value="value" className="bg-gray-950">Sort by Value</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {loading ? (
                <div className="col-span-full py-20 flex justify-center"><Loading message="Loading materials..." /></div>
              ) : filteredMaterials.length === 0 ? (
                <div className="col-span-full py-24 card border-dashed border-border text-center bg-foreground/5 flex flex-col items-center justify-center animate-in zoom-in-95 duration-700 delay-500 fill-mode-both">
                  <div className="mb-4 opacity-20 text-primary">
                    <Package size={64} />
                  </div>
                  <p className="text-xl font-bold text-foreground-muted">No materials found for this project</p>
                </div>
              ) : (
                filteredMaterials.map((item, idx) => (
                  <div key={item._id} className="animate-in fade-in zoom-in-95 duration-700 fill-mode-both" style={{ animationDelay: `${idx * 100 + 600}ms` }}>
                    <MaterialItem
                      item={item}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      formatCurrency={formatCurrency}
                      isClient={isClient}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        )}



        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-background/90 backdrop-blur-xl z-[4000] flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card w-full max-w-2xl rounded-3xl border border-border shadow-2xl animate-scale-in flex flex-col max-h-[90vh] overflow-hidden bg-card">
              <div className="p-8 border-b border-border flex justify-between items-center bg-foreground/5">
                <div>
                  <h2 className="text-2xl font-bold">{editingMaterial ? "Edit Material" : "Add Material"}</h2>
                  <p className="text-xs font-bold text-foreground-muted uppercase tracking-widest mt-1">Project Inventory Information</p>
                </div>
                <button className="p-3 text-foreground-muted hover:text-foreground hover:bg-foreground/5 rounded-xl transition-all" onClick={() => setShowForm(false)}><FaTimes /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 overflow-y-auto space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Select Purchased Resource</label>
                    <div className="relative">
                      <select
                        required
                        disabled={editingMaterial !== null}
                        value={formData.purchaseRequestId || ""}
                        onChange={e => {
                          const req = purchaseRequests.find(r => r._id === e.target.value);
                          if (req) {
                            setFormData({
                              ...formData,
                              purchaseRequestId: req._id,
                              materialId: req.materialId?._id || req.materialId,
                              supplierId: req.supplierId?._id || req.supplierId,
                              quantity: parseFloat(req.quantity) || 0,
                              unitPrice: req.totalAmount / (parseFloat(req.quantity) || 1),
                              notes: `Auto-sync: Purchase Request #${req._id.toString().slice(-6)}`
                            });
                          }
                        }}
                        className="w-full font-bold text-sm disabled:opacity-50"
                      >
                        <option value="" className="bg-gray-950">Pick an approved & paid resource</option>
                        {purchaseRequests.filter(r => r.status === 'Approved' && r.paymentStatus === 'Paid').map(r => (
                          <option key={r._id} value={r._id} className="bg-gray-950">
                            {r.material} - {r.quantity} {r.materialId?.unit || 'units'} (via {r.supplierId?.name || 'Global Partner'})
                          </option>
                        ))}
                      </select>
                    </div>
                    {!editingMaterial && purchaseRequests.length === 0 && (
                      <p className="text-[9px] font-bold text-rose-500 uppercase tracking-widest ml-1 mt-1">No pending approved/paid purchases found for this project.</p>
                    )}
                  </div>

                  {formData.materialId && (
                    <div className="md:col-span-2 grid grid-cols-2 gap-4 animate-fade-in">
                      <div className="p-4 bg-foreground/5 border border-border rounded-2xl">
                        <p className="text-[8px] font-black text-foreground-muted uppercase tracking-widest mb-1">Quantity</p>
                        <p className="text-sm font-bold">{formData.quantity}</p>
                      </div>
                      <div className="p-4 bg-foreground/5 border border-border rounded-2xl">
                        <p className="text-[8px] font-black text-foreground-muted uppercase tracking-widest mb-1">Unit Price</p>
                        <p className="text-sm font-bold text-primary">{formatCurrency(formData.unitPrice)}</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Quantity</label>
                    <input type="number" step="0.01" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} className="w-full px-5 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none text-sm font-bold" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Unit Price (NPR)</label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={editingMaterial !== null}
                      value={formData.unitPrice}
                      onChange={e => setFormData({ ...formData, unitPrice: e.target.value })}
                      className="w-full px-5 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none text-sm font-bold text-primary disabled:opacity-50"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">{editingMaterial ? "Purchased Date" : "Delivery Date"}</label>
                    <input
                      type="date"
                      disabled={editingMaterial !== null}
                      value={formData.deliveryDate}
                      onChange={e => setFormData({ ...formData, deliveryDate: e.target.value })}
                      className="w-full px-5 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none font-bold text-sm disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Notes</label>
                    <textarea rows="3" value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full px-5 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none resize-none font-medium text-sm" placeholder="Additional details..."></textarea>
                  </div>
                </div>
              </form>
              <div className="p-8 bg-foreground/5 border-t border-border flex justify-end gap-3">
                <button className="btn btn-secondary px-8 font-bold" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-primary px-10 font-bold shadow-xl shadow-primary/20" onClick={handleSubmit} disabled={opLoading}>
                  {opLoading ? "Saving..." : (editingMaterial ? "Update" : "Add Material")}
                </button>
              </div>
            </div>
          </div>
        )}

        {notification.message && (
          <>
            {notification.type === "error" ? (
              <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
            ) : (
              <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
            )}
          </>
        )}


      </main>
    </div>
  );
};

const StatCard = ({ label, value, icon, color, bg }) => (
  <div className={`card ${bg} border border-border p-8 flex flex-col gap-2 relative overflow-hidden group hover:border-primary/30 transition-all`}>
    <div className={`text-2xl font-bold ${color} z-10 animate-fade-in`}>{value}</div>
    <div className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest z-10">{label}</div>
    <div className={`absolute -right-4 -bottom-4 text-7xl opacity-5 transform group-hover:scale-110 transition-transform ${color}`}>
      {icon}
    </div>
  </div>
);

const MaterialItem = ({ item, onEdit, onDelete, formatCurrency, isClient }) => (
  <div className="card p-0 overflow-hidden border-border hover:border-primary/40 group transform transition-all hover:-translate-y-2 shadow-xl shadow-primary/5 flex flex-col h-full bg-card text-left">
    <div className="p-8 space-y-6 flex-1">
      <div className="flex justify-between items-start">
        <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary border border-border shadow-inner group-hover:bg-primary/20 transition-all">
          <FaBoxOpen size={20} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider bg-foreground/5 px-2 py-1 rounded text-foreground-muted border border-border">{item.material?.category || "Uncategorized"}</span>
      </div>

      <div>
        <h3 className="text-xl font-bold leading-tight mb-1 line-clamp-1">{item.material?.name}</h3>
        <p className="text-xs font-bold text-foreground-muted flex items-center gap-2">
          Supplier: {item.supplier?.name || item.supplierName || "Company"}
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border 
            ${item.status === 'Approved' ? 'text-emerald-500 bg-emerald-500/5 border-emerald-500/20' :
              item.status === 'Rejected' ? 'text-rose-500 bg-rose-500/5 border-rose-500/20' :
                'text-amber-500 bg-amber-500/5 border-amber-500/20'}`}>
            {item.status || 'Approved'}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest border 
            ${item.paymentStatus === 'Paid' ? 'text-emerald-500 bg-emerald-500/5 border-emerald-500/20' :
              item.paymentStatus === 'Pending Verification' ? 'text-amber-500 bg-amber-500/5 border-amber-500/20' :
                'text-rose-500 bg-rose-500/5 border-rose-500/20'}`}>
            {item.paymentStatus || 'Paid'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-foreground/5 p-4 rounded-2xl border border-border">
          <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest mb-1">Quantity</p>
          <p className="text-lg font-bold">{item.quantity} <span className="text-xs opacity-40 font-medium">{item.material?.unit}</span></p>
        </div>
        <div className="bg-foreground/5 p-4 rounded-2xl border border-border">
          <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest mb-1">Total Value</p>
          <p className="text-lg font-bold text-primary">{formatCurrency(item.quantity * item.unitPrice)}</p>
        </div>
      </div>

      {item.notes && (
        <p className="text-sm font-medium text-foreground-muted line-clamp-2 italic border-l-2 border-primary/20 pl-4">
          {item.notes}
        </p>
      )}
    </div>

    <div className="px-8 py-4 border-t border-border flex justify-between items-center bg-foreground/5 group-hover:bg-primary/5 transition-colors mt-auto">
      <div className="flex items-center gap-2 text-foreground-muted">
        <FaCalendarAlt className="text-xs" />
        <span className="text-xs font-bold">
          {item.purchasedAt ? new Date(item.purchasedAt).toLocaleDateString() : (item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString() : "Pending")}
        </span>
      </div>
      {!isClient && (
        <div className="flex gap-1">
          <button className="p-2 text-primary hover:bg-foreground/5 rounded-lg transition-all" onClick={() => onEdit(item)}><FaEdit /></button>
          <button className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all" onClick={() => onDelete(item._id)}><FaTrash /></button>
        </div>
      )}
    </div>
  </div>
);



export default Materials;