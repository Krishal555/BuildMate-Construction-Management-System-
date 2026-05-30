import React, { useState, useEffect } from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { getTenants } from "../../services/adminService.js";
import { getSuppliers, getContractors } from "../../services/dashboardService.js";
import api from "../../services/apiClient.js";
import { usePermissions } from "../../hooks/usePermissions.js";
import { Package, TrendingUp, CheckCircle, Search, Store, Plus, Edit2, Trash2, MapPin, X, Tag, XCircle, ShoppingBag, Users, Briefcase } from "lucide-react";
const CATEGORIES = ["Structural", "Finishing", "Electrical", "Plumbing", "HVAC", "Safety", "Landscaping", "Other"];
const formatNPR = (val) => `NPR ${Number(val || 0).toLocaleString("en-NP")}`;

const BLANK_FORM = { materialId: "", price: "", location: "", availability: true, companyId: "" };

const SupplierMarketplace = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");

  // Tenants list for supplier selection
  const [tenants, setTenants] = useState([]);
  const [tenantsLoading, setTenantsLoading] = useState(true);

  // Global catalog state
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");

  // Fetch tenants on mount
  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const tenants = await getTenants(token);
        setTenants(tenants || []);
      } catch (e) {
        addToast(e.message || "Failed to load tenants", "error");
      } finally {
        setTenantsLoading(false);
      }
    };
    fetchTenants();
  }, []);

  const { canPerform } = usePermissions();


  // My listings (supplier's own SupplierCatalog entries)
  const [myListings, setMyListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null = new, object = edit
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);

  // Tab
  const [activeTab, setActiveTab] = useState("catalog"); // "catalog" | "mylistings" | "suppliers" | "contractors"

  // Suppliers / Contractors lists
  const [suppliersList, setSuppliersList] = useState([]);
  const [suppliersLoadingList, setSuppliersLoadingList] = useState(false);
  const [contractorsList, setContractorsList] = useState([]);
  const [contractorsLoadingList, setContractorsLoadingList] = useState(false);

  const me = (() => {
    try { return JSON.parse(atob(token.split(".")[1])); } catch { return {}; }
  })();

  useEffect(() => { fetchCatalog(); }, [catalogSearch, catalogCategory]);
  useEffect(() => { fetchMyListings(); }, []);
  useEffect(() => { if (activeTab === 'suppliers') fetchSuppliers(); if (activeTab === 'contractors') fetchContractorsList(); }, [activeTab]);

  const fetchCatalog = async () => {
    try {
      setCatalogLoading(true);
      const params = new URLSearchParams();
      if (catalogSearch) params.set("search", catalogSearch);
      if (catalogCategory) params.set("category", catalogCategory);
      const result = await api.get(`suppliers/global/materials?${params}`);
      setCatalog(result.materials || []);
    } catch {
      addToast("Failed to load material catalog", "error");
    } finally {
      setCatalogLoading(false);
    }
  };

  const fetchMyListings = async () => {
    try {
      setListingsLoading(true);
      const result = await api.get(`suppliers/${me.userId}/catalog`);
      setMyListings(result.catalog || []);
    } catch {
      addToast("Failed to load your listings", "error");
    } finally {
      setListingsLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      setSuppliersLoadingList(true);
      const res = await getSuppliers(token);
      setSuppliersList(res.data || res.suppliers || []);
    } catch (err) {
      addToast(err.message || "Failed to load suppliers", "error");
    } finally { setSuppliersLoadingList(false); }
  };

  const fetchContractorsList = async () => {
    try {
      setContractorsLoadingList(true);
      const res = await getContractors(token);
      setContractorsList(res.data || res.contractors || []);
    } catch (err) {
      addToast(err.message || "Failed to load contractors", "error");
    } finally { setContractorsLoadingList(false); }
  };

  const openAddForMaterial = (material) => {
    setEditingItem(null);
    setForm({ ...BLANK_FORM, materialId: material._id });
    setShowModal(true);
  };

  const openEdit = (listing) => {
    setEditingItem(listing);
    setForm({
      materialId: listing.materialId?._id || listing.materialId,
      price: listing.price,
      location: listing.location,
      availability: listing.availability,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    try {
      setSaving(true);
      if (editingItem) {
        const result = await api.put(`suppliers/catalog/${editingItem._id}`, form);
        if (!result.success) { addToast(result.message || "Operation failed", "error"); return; }
        addToast("Listing updated successfully", "success");
      } else {
        const result = await api.post(`suppliers/catalog`, form);
        if (!result.success) { addToast(result.message || "Operation failed", "error"); return; }
        addToast("Price listing added to marketplace!", "success");
      }
      setShowModal(false);
      setEditingItem(null);
      setForm(BLANK_FORM);
      fetchMyListings();
    } catch (err) {
      addToast(err.message || "Operation failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this listing from the marketplace?")) return;
    try {
      const result = await api.delete(`suppliers/catalog/${id}`);
      if (!result.success) { addToast(result.message || "Failed to remove listing", "error"); return; }
      addToast("Listing removed", "success");
      fetchMyListings();
    } catch {
      addToast("Failed to remove listing", "error");
    }
  };

  // Map materialId => my listing for quick lookup
  const myListingMap = myListings.reduce((acc, l) => {
    acc[l.materialId?._id || l.materialId] = l;
    return acc;
  }, {});

  const selectedMaterial = editingItem
    ? editingItem.materialId
    : catalog.find((m) => m._id === form.materialId);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5">
            <Store size={12} /> Supplier Portal
          </p>
          <h1 className="text-3xl font-black text-foreground">Material Marketplace</h1>
          <p className="text-foreground-muted mt-1 text-sm">
            Browse the global material catalog and list your prices for clients to discover
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-[10px] font-bold text-foreground-muted uppercase">My Active Listings</p>
            <p className="text-2xl font-black text-primary">{myListings.filter(l => l.availability).length}</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: "Global Materials", value: catalog.length, icon: Package, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
          { label: "My Total Listings", value: myListings.length, icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
          { label: "Available Now", value: myListings.filter(l => l.availability).length, icon: CheckCircle, color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`card p-5 border ${k.border}`}>
              <div className="flex items-center justify-between mb-3">
                <p className="data-label">{k.label}</p>
                <div className={`w-8 h-8 rounded-xl ${k.bg} border ${k.border} flex items-center justify-center`}>
                  <Icon size={14} className={k.color} />
                </div>
              </div>
              <p className={`text-2xl font-black ${k.color}`}>{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-foreground/[0.03] border border-border w-fit">
        {[
          { id: "catalog", label: "Global Catalog", icon: Package },
          { id: "mylistings", label: "My Listings", icon: Store },
          { id: "suppliers", label: "Suppliers", icon: Users },
          { id: "contractors", label: "Contractors", icon: Briefcase },
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Global Catalog Tab */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
                <input
                  type="text"
                  placeholder="Search materials by name or code..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm placeholder:text-foreground-muted/50 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>
              <select
                value={catalogCategory}
                onChange={(e) => setCatalogCategory(e.target.value)}
                className="px-4 py-2.5 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50 w-48"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Material Cards Grid */}
          {catalogLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card p-5 animate-pulse h-36 bg-foreground/5" />
              ))}
            </div>
          ) : catalog.length === 0 ? (
            <div className="card p-12 text-center">
              <Package size={32} className="text-foreground-muted/30 mx-auto mb-3" />
              <p className="text-foreground-muted text-sm italic">
                No materials in the global catalog yet. The admin hasn't added any materials.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalog.map(material => {
                const myListing = myListingMap[material._id];
                return (
                  <div
                    key={material._id}
                    className={`card p-5 transition-all hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 group ${
                      myListing ? "border-emerald-500/30 bg-emerald-500/[0.02]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                          <span className="text-primary font-black text-sm">{material.name.charAt(0)}</span>
                        </div>
                        <div>
                          <h4 className="text-foreground font-bold text-sm leading-tight">{material.name}</h4>
                          {material.code && (
                            <p className="text-foreground-muted text-[10px] font-mono">{material.code}</p>
                          )}
                        </div>
                      </div>
                      {myListing && (
                        <span className="text-[9px] font-black bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                          LISTED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-md border border-primary/20">
                        {material.category}
                      </span>
                      <span className="text-[10px] text-foreground-muted">/ {material.unit}</span>
                    </div>

                    {myListing ? (
                        <div className="space-y-2">
                        <div className="flex items-center justify-between p-2.5 rounded-lg bg-foreground/[0.03] border border-border">
                          <div>
                            <p className="text-foreground font-black text-sm">{formatNPR(myListing.price)}</p>
                            <p className="text-foreground-muted text-[10px] flex items-center gap-1">
                              <MapPin size={9} /> {myListing.location}
                            </p>
                          </div>
                          <div className={`w-2 h-2 rounded-full ${myListing.availability ? "bg-emerald-400" : "bg-rose-400"}`} />
                        </div>
                        <div className="flex gap-1.5">
                          {canPerform("edit") && (
                            <button
                              onClick={() => openEdit(myListing)}
                              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                            >
                              <Edit2 size={11} /> Edit Price
                            </button>
                          )}
                          {canPerform("delete") && (
                            <button
                              onClick={() => handleDelete(myListing._id)}
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors border border-rose-500/20"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      canPerform("create") && (
                        <button
                          onClick={() => openAddForMaterial(material)}
                          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[11px] font-bold bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all border border-primary/20 hover:border-primary hover:shadow-lg hover:shadow-primary/20"
                        >
                          <Plus size={12} /> Add My Price
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* My Listings Tab */}
      {activeTab === "mylistings" && (
        <div className="space-y-4">
          {listingsLoading ? (
            <div className="card overflow-hidden animate-pulse">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="px-5 py-4 border-b border-border">
                  <div className="h-4 bg-foreground/10 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : myListings.length === 0 ? (
            <div className="card p-12 text-center">
              <ShoppingBag size={32} className="text-foreground-muted/30 mx-auto mb-3" />
              <p className="text-foreground-muted text-sm mb-2">You haven't listed any prices yet.</p>
              <button
                onClick={() => setActiveTab("catalog")}
                className="btn btn-primary text-xs"
              >
                Browse Global Catalog
              </button>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-border bg-foreground/[0.01] flex items-center justify-between">
                <h3 className="font-black text-sm text-foreground flex items-center gap-2">
                  <Store size={14} className="text-primary" /> My Price Listings
                </h3>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  {myListings.length} Total
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-foreground/[0.01]">
                    <tr className="border-b border-border">
                      <th className="px-5 py-3 text-left data-label">Material</th>
                      <th className="px-5 py-3 text-left data-label">Category</th>
                      <th className="px-5 py-3 text-left data-label">My Price</th>
                      <th className="px-5 py-3 text-left data-label">Location</th>
                      <th className="px-5 py-3 text-center data-label">Status</th>
                      <th className="px-5 py-3 text-center data-label">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {myListings.map(listing => (
                      <tr key={listing._id} className="hover:bg-foreground/[0.02] transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                              <span className="text-primary font-black text-[10px]">
                                {listing.materialId?.name?.charAt(0) || "?"}
                              </span>
                            </div>
                            <div>
                              <p className="text-foreground font-bold text-xs">{listing.materialId?.name || "Unknown"}</p>
                              {listing.materialId?.code && (
                                <p className="text-foreground-muted text-[9px] font-mono">{listing.materialId.code}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-[10px] font-bold bg-foreground/5 text-foreground-muted px-2 py-0.5 rounded-md border border-border">
                            {listing.materialId?.category || "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-foreground font-black text-sm">{formatNPR(listing.price)}</p>
                          <p className="text-foreground-muted text-[10px]">per {listing.materialId?.unit || "unit"}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-foreground-muted text-xs flex items-center gap-1">
                            <MapPin size={10} className="text-primary shrink-0" /> {listing.location}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {listing.availability ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              <CheckCircle size={9} /> In Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                              <XCircle size={9} /> Out of Stock
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-1">
                            {canPerform("edit") && (
                              <button
                                onClick={() => openEdit(listing)}
                                className="p-1.5 rounded-lg hover:bg-primary/10 transition-colors text-primary"
                                title="Edit listing"
                              >
                                <Edit2 size={12} />
                              </button>
                            )}
                            {canPerform("delete") && (
                              <button
                                onClick={() => handleDelete(listing._id)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors text-rose-400"
                                title="Remove listing"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Suppliers Tab */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          {suppliersLoadingList ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (<div key={i} className="card p-5 animate-pulse h-24" />))}
            </div>
          ) : suppliersList.length === 0 ? (
            <div className="card p-8 text-center">No suppliers found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliersList.map(s => (
                <div key={s._id} className="card p-4 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold">{s.name || s.companyName}</h4>
                    <p className="text-xs text-foreground-muted">{s.email || s.contactEmail}</p>
                    <p className="text-xs text-foreground-muted">{s.phone || s.contactPhone}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setSelectedSupplier(s)} className="btn btn-secondary flex-1 text-xs">View</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Contractors Tab */}
      {activeTab === 'contractors' && (
        <div className="space-y-4">
          {contractorsLoadingList ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (<div key={i} className="card p-5 animate-pulse h-24" />))}
            </div>
          ) : contractorsList.length === 0 ? (
            <div className="card p-8 text-center">No contractors found.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {contractorsList.map(c => (
                <div key={c._id} className="card p-4 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold">{c.name || c.companyName}</h4>
                    <p className="text-xs text-foreground-muted">{c.email || c.contactEmail}</p>
                    <p className="text-xs text-foreground-muted">{c.phone || c.contactPhone}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setSelectedSupplier(c)} className="btn btn-secondary flex-1 text-xs">View</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Price Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
        >
          <div className="card p-6 w-full max-w-md animate-fade-up">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-black text-foreground">
                  {editingItem ? "Update Price Listing" : "Add Price Listing"}
                </h2>
                {selectedMaterial && (
                  <p className="text-xs text-foreground-muted mt-0.5">
                    For: <span className="text-primary font-bold">{selectedMaterial.name}</span>
                    {selectedMaterial.category && ` · ${selectedMaterial.category}`}
                    {selectedMaterial.unit && ` · per ${selectedMaterial.unit}`}
                  </p>
                )}
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-foreground/5 transition-colors">
                <X size={18} className="text-foreground-muted" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1 flex items-center gap-1.5">
                  <Tag size={10} /> Your Price (NPR) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                  className="input-field"
                  placeholder="e.g. 850"
                />
                {selectedMaterial?.unit && (
                  <p className="text-[10px] text-foreground-muted mt-1 ml-1">Price per {selectedMaterial.unit}</p>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1 flex items-center gap-1.5">
                  <MapPin size={10} /> Supply Location *
                </label>
                <input
                  required
                  type="text"
                  value={form.location}
                  onChange={e => setForm({ ...form, location: e.target.value })}
                  className="input-field"
                  placeholder="e.g. Kathmandu, Lalitpur"
                />

              </div>

              <div>
                <label className="text-[10px] font-bold text-foreground-muted uppercase mb-1.5 block ml-1">
                  Availability
                </label>
                <div className="flex gap-3">
                  {[
                    { value: true, label: "In Stock", color: "emerald" },
                    { value: false, label: "Out of Stock", color: "rose" },
                  ].map(opt => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setForm({ ...form, availability: opt.value })}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                        form.availability === opt.value
                          ? opt.color === "emerald"
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                            : "bg-rose-500/20 text-rose-400 border-rose-500/40"
                          : "bg-foreground/[0.03] text-foreground-muted border-border"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary flex-1"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1 shadow-lg shadow-primary/20"
                  disabled={saving}
                >
                  {saving ? "Saving..." : editingItem ? "Update Listing" : "Publish Listing"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierMarketplace;
