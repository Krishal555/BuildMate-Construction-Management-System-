import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { Package, AlertTriangle, TrendingDown, Search, Plus, Edit2, Trash2, X } from "lucide-react";
import * as adminService from "../../services/adminService.js";

const formatNPR = (val) => `NPR ${Number(val || 0).toLocaleString("en-NP")}`;

const BLANK_MATERIAL = {
  name: "",
  code: "",
  category: "Structural",
  unit: "unit",
  allocated: 0,
  used: 0,
  rate: 0,
  supplierName: "N/A",
  projectId: "", // Optional in admin CRUD if we don't strictly require it
  userId: "", // Typically assigned to the admin or a specific user
};

const CATEGORIES = ["Structural", "Finishing", "Electrical", "Plumbing", "HVAC", "Safety", "Landscaping", "Other"];

const InventoryManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  const [overview, setOverview] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [groupedRates, setGroupedRates] = useState([]);
  const [expandedMaterials, setExpandedMaterials] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1 });
  
  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [form, setForm] = useState(BLANK_MATERIAL);
  const [saving, setSaving] = useState(false);

  // Lookups for better UX
  const [projects, setProjects] = useState([]);
  const [usersList, setUsersList] = useState([]);

  useEffect(() => {
    const fetchLookups = async () => {
      try {
        const [projData, userData] = await Promise.all([
          adminService.getProjects(token),
          adminService.getUsers(token, { limit: 100 })
        ]);
        setProjects(projData.data || []);
        setUsersList(userData.users || []);
      } catch (err) { console.error("Lookup error", err); }
    };
    fetchLookups();
  }, []);

  useEffect(() => { fetchAll(); }, [currentPage, search, categoryFilter]);

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [overviewData, materialsData, marketplaceData] = await Promise.all([
        adminService.getInventoryOverview(token),
        adminService.getAllMaterials(token, { 
          page: currentPage, 
          limit: 10, 
          search: search || undefined, 
          category: categoryFilter || undefined 
        }),
        adminService.getGroupedMarketplaceRates(token),
      ]);
      setOverview(overviewData.inventory || {});
      setMaterials(materialsData.materials || []);
      setPagination(materialsData.pagination || { pages: 1 });
      setGroupedRates(marketplaceData.grouped || []);
    } catch { 
      addToast("Failed to load inventory data", "error"); 
    } finally { 
      setLoading(false); 
    }
  };

  const toggleExpand = (id) => {
    const next = new Set(expandedMaterials);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedMaterials(next);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    try {
      setSaving(true);
      if (editingMaterial) {
        await adminService.updateMaterial(token, editingMaterial._id, form);
        addToast("Material updated successfully", "success");
      } else {
        await adminService.createMaterial(token, form);
        addToast("Material created successfully", "success");
      }
      setShowModal(false);
      setEditingMaterial(null);
      setForm(BLANK_MATERIAL);
      fetchAll();
    } catch (err) {
      addToast(err.message || "Operation failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (m) => {
    setEditingMaterial(m);
    setForm({ ...m, projectId: m.projectId?._id || m.projectId, userId: m.userId?._id || m.userId });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) return;
    try {
      await adminService.deleteMaterial(token, id);
      addToast("Material deleted successfully", "success");
      fetchAll();
    } catch (err) {
      addToast(err.message || "Deletion failed", "error");
    }
  };

  const kpis = overview ? [
    { label: "Total Materials", value: overview.totalMaterials || 0, icon: Package, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    { label: "Low Stock Items", value: overview.lowStockMaterials?.length || 0, icon: AlertTriangle, color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
    { label: "Total Inventory Value", value: formatNPR(overview.totalValue || 0), icon: TrendingDown, color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  ] : [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Package size={12} /> Inventory Management</p>
          <h1 className="text-3xl font-black text-foreground">Material Repository</h1>
          <p className="text-foreground-muted mt-1 text-sm">Manage and monitor all construction materials across the platform</p>
        </div>
        <button onClick={() => { setEditingMaterial(null); setForm(BLANK_MATERIAL); setShowModal(true); }} className="btn btn-primary flex items-center gap-2">
          <Plus size={16} /> Add Material
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {kpis.map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`card p-5 border ${k.border}`}>
              <div className="flex items-center justify-between mb-3">
                <p className="data-label">{k.label}</p>
                <div className={`w-8 h-8 rounded-xl ${k.bg} border ${k.border} flex items-center justify-center`}><Icon size={14} className={k.color} /></div>
              </div>
              <p className={`text-2xl font-black ${k.color}`}>{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input 
              type="text" 
              placeholder="Search by name or code..." 
              value={search} 
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors" 
            />
          </div>
          <select 
            value={categoryFilter} 
            onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 w-48"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Materials Table */}
        <div className="space-y-4">
          <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2 text-foreground">
            <Package size={14} className="text-primary" /> Internal Inventory
          </h3>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-foreground/[0.01]">
                  <tr className="border-b border-border">
                    <th className="px-5 py-4 text-left data-label">Material</th>
                    <th className="px-5 py-4 text-left data-label">Added On</th>
                    <th className="px-5 py-4 text-center data-label">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td colSpan="4" className="px-5 py-6"><div className="h-4 bg-foreground/10 rounded w-full" /></td>
                      </tr>
                    ))
                  ) : materials.length > 0 ? (
                    // Logic to avoid duplicates: group by name and take most recent
                    Object.values(materials.reduce((acc, m) => {
                      if (!acc[m.name] || new Date(m.createdAt) > new Date(acc[m.name].createdAt)) {
                        acc[m.name] = m;
                      }
                      return acc;
                    }, {})).map(m => {
                      return (
                        <tr key={m._id} className="hover:bg-foreground/[0.02] transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                                <span className="text-primary font-black text-[10px]">{m.name.charAt(0).toUpperCase()}</span>
                              </div>
                              <div>
                                <p className="text-foreground font-bold leading-tight text-xs">{m.name}</p>
                                <p className="text-foreground-muted text-[9px]">{m.category}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-foreground-muted text-[11px] font-medium">
                            <div className="flex flex-col">
                              <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                              <span className="text-[9px] opacity-60">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors text-primary" title="Edit">
                                <Edit2 size={12} />
                              </button>
                              <button onClick={() => handleDelete(m._id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors text-rose-400" title="Delete">
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-5 py-12 text-center text-foreground-muted italic">No materials found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-foreground/[0.01]">
                <div className="flex gap-2 mx-auto">
                  <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} className="p-1.5 rounded-lg border border-border disabled:opacity-30"><X size={12} className="rotate-180" /></button>
                  <span className="text-[10px] font-bold self-center">{currentPage} / {pagination.pages}</span>
                  <button onClick={() => setCurrentPage(prev => Math.min(pagination.pages, prev + 1))} disabled={currentPage === pagination.pages} className="p-1.5 rounded-lg border border-border disabled:opacity-30"><X size={12} /></button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Marketplace Price Matrix */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-black text-sm uppercase tracking-wider flex items-center gap-2 text-foreground">
              <TrendingDown size={14} className="text-emerald-400" /> Marketplace Matrix
            </h3>
            <span className="text-[9px] font-black bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">LIVE RATES</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-3">
              {[...Array(3)].map((_, i) => <div key={i} className="card p-5 h-14 animate-pulse bg-foreground/5" />)}
            </div>
          ) : groupedRates.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {groupedRates.map(group => {
                const isExpanded = expandedMaterials.has(group._id);
                return (
                  <div key={group._id} className={`card overflow-hidden transition-all duration-300 ${isExpanded ? "border-primary/40 ring-1 ring-primary/10" : "hover:border-primary/20"}`}>
                    {/* Material Row (Clickable) */}
                    <div 
                      onClick={() => toggleExpand(group._id)}
                      className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-foreground/[0.01] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${isExpanded ? "bg-primary text-white" : "bg-primary/10 text-primary"}`}>
                          <Package size={14} />
                        </div>
                        <div>
                          <h4 className="font-bold text-foreground text-xs leading-tight">{group.materialName}</h4>
                          <p className="text-[9px] text-foreground-muted uppercase tracking-widest font-bold">{group.providers.length} Providers</p>
                        </div>
                      </div>
                      <div className={`transition-transform duration-300 ${isExpanded ? "rotate-180 text-primary" : "text-foreground-muted"}`}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                      </div>
                    </div>

                    {/* Providers Sub-list (Accordion) */}
                    {isExpanded && (
                      <div className="border-t border-border bg-foreground/[0.01] animate-fade-down duration-200">
                        <div className="divide-y divide-border/40">
                          {group.providers.map(p => (
                            <div key={p._id} className="px-4 py-3 flex items-center justify-between group hover:bg-primary/[0.02] transition-colors">
                              <div>
                                <p className="text-[11px] text-foreground font-semibold group-hover:text-primary transition-colors">{p.supplierName}</p>
                                <p className="text-primary/70 font-bold text-[9px] uppercase">{p.companyName || "Independent"}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-foreground font-black text-xs">{formatNPR(p.price)}</p>
                                <p className={`text-[8px] font-bold uppercase ${p.availability ? "text-emerald-400" : "text-rose-400"}`}>
                                  {p.availability ? "In Stock" : "Out of Stock"}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card p-8 text-center text-foreground-muted text-xs italic">No marketplace provider data found.</div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <div className="card p-6 w-full max-w-lg animate-fade-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-foreground">{editingMaterial ? "Edit Material" : "Add New Material"}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors"><X size={20} className="text-foreground-muted" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-6">
              {/* Material Definition */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-primary/10 pb-1.5">
                  <div className="w-5 h-5 rounded bg-primary/10 flex items-center justify-center text-primary"><Package size={12} /></div>
                  <p className="text-[10px] font-black text-primary uppercase tracking-widest">Material Definition</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">What is the material name?</label>
                    <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="e.g. Portland Cement" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Reference Code</label>
                    <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="input-field" placeholder="e.g. CEMENT-001" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Classification</label>
                    <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field">
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Quantities & Logistics */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-emerald-500/10 pb-1.5">
                  <div className="w-5 h-5 rounded bg-emerald-500/10 flex items-center justify-center text-emerald-400"><TrendingDown size={12} /></div>
                  <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Quantities & Logistics</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Measurement Unit</label>
                    <input required value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="input-field" placeholder="Bags, kg, tons..." />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Initial Allocated Qty</label>
                    <input type="number" value={form.allocated} onChange={e => setForm({ ...form, allocated: Number(e.target.value) })} className="input-field" />
                  </div>
                </div>
              </div>

              {/* Administrative Assignment */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-amber-500/10 pb-1.5">
                  <div className="w-5 h-5 rounded bg-amber-500/10 flex items-center justify-center text-amber-400"><Shield size={12} /></div>
                  <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">Administrative Assignment</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Link to Construction Project</label>
                    <select required value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })} className="input-field">
                      <option value="">Select Target Project</option>
                      {projects.map(p => <option key={p._id} value={p._id}>{p.title} - {p.location}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">Assign Responsible Officer</label>
                    <select required value={form.userId} onChange={e => setForm({ ...form, userId: e.target.value })} className="input-field">
                      <option value="">Select Responsible User</option>
                      {usersList.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t border-border mt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary flex-1" disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary flex-1 shadow-lg shadow-primary/20" disabled={saving}>
                  {saving ? "Processing..." : editingMaterial ? "Update Material" : "Register Material"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryManagement;
