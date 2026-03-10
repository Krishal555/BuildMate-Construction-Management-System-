import React, { useEffect, useState, useCallback, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getCompanies,
  getGlobalResources,
  createPrice,
  updatePrice,
  deletePrice,
  getMaterials,
} from "../../services/resourceService.js";
import { createPurchaseRequest, getProjects, getPurchaseRequests, initiateKhaltiPayment } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import PaymentModal from "../../components/ui/modals/PaymentModal.jsx";
import { generateReceipt } from "../../utils/receiptGenerator.js";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  EnvelopeIcon,
  PhoneIcon,
  UserIcon,
  BuildingOfficeIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  PencilIcon,
  TrashIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  CircleStackIcon,
  GlobeAltIcon,
  CubeIcon,
  FunnelIcon,
  ArrowsUpDownIcon,
  TruckIcon,
  ClipboardDocumentCheckIcon,
  CalendarDaysIcon,
  ListBulletIcon,
  Squares2X2Icon
} from "@heroicons/react/24/outline";
import { Send } from "lucide-react";

const GlobalResources = () => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");
  const location = useLocation();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [activeTab, setActiveTab] = useState("marketplace");
  const [viewMode, setViewMode] = useState("table"); // 'card' or 'table'
  const [resources, setResources] = useState([]);
  const [projects, setProjects] = useState([]);
  const [userRequests, setUserRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [form, setForm] = useState({ companyId: "", materialId: "", price: "", location: "" });
  const [editingResource, setEditingResource] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);

  // Purchase Request State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [requestForm, setRequestForm] = useState({
    projectId: "",
    materialName: "",
    quantity: "",
    totalAmount: 0,
    supplierId: "",
    unitPrice: 0
  });
  const [requestLoading, setRequestLoading] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCompany, setFilterCompany] = useState("");
  const [filterMaterial, setFilterMaterial] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await getPurchaseRequests(token);
      const rArr = Array.isArray(res) ? res : (res.purchaseRequests || []);

      // Filter for requests where the current user is the requester
      // Logic handles both populated (object) and unpopulated (string) requesterId
      const filtered = rArr.filter(r => {
        const rId = r.requesterId?._id || r.requesterId;
        return String(rId) === String(user?._id);
      });

      setUserRequests(filtered);
    } catch (err) { console.error("Failed to load requests", err); }
  }, [token, user?._id]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resourcesRes, companiesRes, materialsRes, projectsRes] = await Promise.all([
        getGlobalResources(token),
        getCompanies(token),
        getMaterials(token),
        getProjects(token)
      ]);

      setResources(Array.isArray(resourcesRes.data) ? resourcesRes.data : []);
      setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);
      setMaterials(Array.isArray(materialsRes.data) ? materialsRes.data : []);

      const pList = projectsRes.projects || projectsRes || [];
      setProjects(Array.isArray(pList) ? pList : []);

      await fetchRequests();
    } catch (err) { setError("Failed to load resource marketplace."); }
    finally { setLoading(false); }
  }, [token, fetchRequests]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get("tab");
    if (tabParam === "requests") {
      setActiveTab("requests");
    }
  }, [location]);

  const handleSubmitListing = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, price: parseFloat(form.price), location: form.location.trim() };
      if (editingResource) {
        await updatePrice(editingResource._id, payload, token);
        setSuccessMessage("Resource updated successfully.");
      } else {
        payload.supplierId = user._id;
        await createPrice(payload, token);
        setSuccessMessage("New resource added to marketplace.");
      }
      setShowFormModal(false);
      fetchData();
    } catch { setError("Failed to save resource."); }
  };

  const handleCreateRequest = async (paymentMethod) => {
    if (!requestForm.projectId) {
      setError("Please select a project before confirming.");
      return;
    }

    setRequestLoading(true);
    setError("");
    try {
      const res = await createPurchaseRequest(token, {
        projectId: requestForm.projectId,
        supplierId: requestForm.supplierId,
        material: requestForm.materialName,
        quantity: requestForm.quantity,
        totalAmount: requestForm.totalAmount,
        requesterId: user?._id,
        status: "Pending",
        paymentMethod: paymentMethod,
        paymentStatus: paymentMethod === 'Cash' ? 'Pending Verification' : 'Unpaid'
      });

      if (res.error) throw new Error(res.error);

      const requestId = res._id;

      if (paymentMethod === "Khalti") {
        try {
          const payRes = await initiateKhaltiPayment(token, requestId);
          if (payRes.payment_url) {
            window.location.href = payRes.payment_url;
            return;
          }
        } catch (payErr) {
          console.error("Khalti initiation failed:", payErr);
          setError("Order created, but Khalti failed to load. Please try paying from 'My Requests'.");
        }
      } else if (paymentMethod === "Cash") {
        setSuccessMessage(`Order for ${requestForm.quantity} units of ${requestForm.materialName} has been sent! Cash payment selected.`);
        // Provide immediate receipt download
        const receiptData = {
          ...res,
          projectId: projects.find(p => p._id === requestForm.projectId),
          requesterId: user,
          supplierId: { name: groupedArray.find(g => g.material?.name === requestForm.materialName)?.suppliers.find(s => s.supplierId?._id === requestForm.supplierId)?.supplierId?.name || "Supplier" }
        };
        generateReceipt(receiptData);
        setTimeout(() => navigate("/dashboard/receipts"), 1500);
      }

      setShowRequestModal(false);
      setIsConfirming(false);
      fetchRequests();
    } catch (err) {
      setError(err.message || "Failed to finalize the purchase request.");
    } finally {
      setRequestLoading(false);
      setIsPaymentModalOpen(false);
    }
  };

  const handleSelectPaymentMethod = (method) => {
    handleCreateRequest(method);
  };

  const openRequestModal = (supplierId, materialName, unitPrice) => {
    setRequestForm({
      ...requestForm,
      supplierId,
      materialName,
      unitPrice,
      totalAmount: 0,
      quantity: ""
    });
    setIsConfirming(false);
    setShowRequestModal(true);
  };

  const handleQuantityChange = (val) => {
    const qty = parseFloat(val) || 0;
    setRequestForm(prev => ({
      ...prev,
      quantity: val,
      totalAmount: qty * prev.unitPrice
    }));
  };

  const filteredResources = resources.filter(r => {
    const matchesSearch = searchQuery === "" ||
      r.materialId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.supplierId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCompany = filterCompany === "" || r.companyId?._id === filterCompany;
    const matchesMaterial = filterMaterial === "" || r.materialId?._id === filterMaterial;
    const matchesLocation = filterLocation === "" || r.location?.toLowerCase().includes(filterLocation.toLowerCase());
    const matchesPrice = maxPrice === "" || parseFloat(r.price) <= parseFloat(maxPrice);

    return matchesSearch && matchesCompany && matchesMaterial && matchesLocation && matchesPrice;
  });

  const groupedResources = filteredResources.reduce((acc, resource) => {
    const mId = resource.materialId?._id || "unknown";
    if (!acc[mId]) {
      acc[mId] = {
        material: resource.materialId,
        suppliers: [],
      };
    }
    acc[mId].suppliers.push(resource);
    return acc;
  }, {});

  const groupedArray = Object.values(groupedResources);
  const sortedGroupedArray = groupedArray.sort((a, b) => (a.material?.name || "").localeCompare(b.material?.name || ""));

  const formatCurrency = (amount) => new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(amount || 0);

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;

  return (
    <div className="animate-fade-in">
      <main className="max-w-7xl mx-auto py-4">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-10">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                {activeTab === 'marketplace' ? 'Global Inventory' : 'My Requests'}
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-lg font-medium flex items-center gap-2 italic">
                {activeTab === 'marketplace' ? 'Smart Search & Material Procurement Hub' : 'Track and manage your sent procurement orders'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 gap-1">
                <button
                  onClick={() => setActiveTab("marketplace")}
                  className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'marketplace' ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                >
                  Marketplace
                </button>
                <button
                  onClick={() => setActiveTab("requests")}
                  className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'requests' ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                >
                  My Requests
                </button>
              </div>

              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 gap-1">
                <button
                  onClick={() => setViewMode("card")}
                  className={`p-3 rounded-xl transition-all ${viewMode === 'card' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                  title="Card View"
                >
                  <Squares2X2Icon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-3 rounded-xl transition-all ${viewMode === 'table' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                  title="Table View"
                >
                  <ListBulletIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {activeTab === 'marketplace' && (
            <div className="flex gap-4 mb-10">
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`btn btn-secondary px-6 py-4 flex items-center gap-2 ${showAdvancedFilters ? 'bg-primary/20 border-primary text-primary' : ''}`}
              >
                <FunnelIcon className="w-5 h-5" /> Filters
              </button>
              {user?.role === "supplier" && (
                <button
                  onClick={() => { setEditingResource(null); setForm({ companyId: "", materialId: "", price: "", location: "" }); setShowFormModal(true); }}
                  className="btn btn-primary px-8 py-4 text-base shadow-xl flex items-center gap-2 ml-auto"
                >
                  <PlusIcon className="w-5 h-5" /> Add Listing
                </button>
              )}
            </div>
          )}

          {activeTab === 'marketplace' && (
            <div className="card p-8 bg-white/[0.02] border border-white/5 rounded-3xl mb-8 group hover:border-primary/20 transition-all">
              <div className="flex flex-col gap-6">
                <div className="relative">
                  {!searchQuery && (
                    <MagnifyingGlassIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-foreground-muted pointer-events-none" />
                  )}
                  <input
                    type="text"
                    placeholder="Smart Search: Type product name, location, or company..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full ${!searchQuery ? 'pl-16' : 'pl-6'} pr-6 py-5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-semibold text-lg`}
                  />
                </div>

                {showAdvancedFilters && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 animate-slide-down">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Company</label>
                      <select value={filterCompany} onChange={e => setFilterCompany(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-[10px] sm:text-xs font-bold appearance-none cursor-pointer">
                        <option value="" className="bg-gray-950">All Companies</option>
                        {companies.map(c => <option key={c._id} value={c._id} className="bg-gray-950">{c.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Material</label>
                      <select value={filterMaterial} onChange={e => setFilterMaterial(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-[10px] sm:text-xs font-bold appearance-none cursor-pointer">
                        <option value="" className="bg-gray-950">All Materials</option>
                        {materials.map(m => <option key={m._id} value={m._id} className="bg-gray-950">{m.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Location</label>
                      <input
                        type="text"
                        placeholder="City Search..."
                        value={filterLocation}
                        onChange={e => setFilterLocation(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-[10px] sm:text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Max Budget (NPR)</label>
                      <input
                        type="number"
                        placeholder="Enter limit"
                        value={maxPrice}
                        onChange={e => setMaxPrice(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-[10px] sm:text-xs font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </header>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}
        {loading && <Loading message="Syncing Smart Inventory..." />}

        {/* Main Content Area */}
        {activeTab === 'marketplace' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-fade-in">
            {sortedGroupedArray.length === 0 ? (
              <div className="col-span-full py-40 card border-dashed border-white/10 text-center bg-white/[0.01]">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-600">
                  <CubeIcon className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-gray-400">No results match your search</h3>
              </div>
            ) : (
              sortedGroupedArray.map(group => (
                <MaterialComparisonCard
                  key={group.material?._id}
                  material={group.material}
                  suppliers={group.suppliers}
                  userSession={user}
                  onViewSupplier={setSelectedSupplier}
                  onEdit={(r) => { setEditingResource(r); setForm({ companyId: r.companyId?._id || "", materialId: r.materialId?._id || "", price: r.price || "", location: r.location || "" }); setShowFormModal(true); }}
                  onDelete={(id) => { if (window.confirm("Delete listing?")) deletePrice(id, token).then(() => fetchData()); }}
                  formatCurrency={formatCurrency}
                  onRequest={(s) => openRequestModal(s.supplierId?._id, group.material?.name, s.price)}
                />
              ))
            )}
          </div>
        ) : (
          <div className="animate-fade-in">
            {userRequests.length === 0 ? (
              <div className="py-40 card border-dashed border-white/10 text-center bg-white/[0.01] flex flex-col items-center justify-center">
                <div className="mb-4 opacity-10 text-primary">
                  <Send size={64} />
                </div>
                <h3 className="text-xl font-bold text-foreground-muted italic">No purchase requests submitted yet</h3>
                <p className="text-gray-600 mt-2 text-xs font-bold uppercase tracking-widest">Find materials in the marketplace to start procurement</p>
              </div>
            ) : viewMode === 'card' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {userRequests.map((req, idx) => (
                  <div key={req._id || idx} className="card p-0 overflow-hidden border-white/5 hover:border-primary/40 group transition-all bg-neutral-900/40 text-left shadow-2xl">
                    <div className="p-8 space-y-6 flex-1">
                      <div className="flex justify-between items-start">
                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-primary border border-white/10">
                          <TruckIcon className="w-6 h-6" />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${req.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            req.status === 'Rejected' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                              'bg-amber-500/10 text-amber-500 border-amber-500/20'
                            }`}>
                            {req.status || 'Pending'}
                          </span>
                          <span className="text-[8px] font-bold text-foreground-muted bg-white/5 px-2 py-0.5 rounded border border-white/5 uppercase">
                            {new Date(req.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold leading-tight line-clamp-1 text-white uppercase">{req.material || "Bulk Order"}</h3>
                        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mt-1">Project: {req.projectId?.title || "Internal Asset"}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                        <div>
                          <p className="text-[8px] font-bold text-gray-600 uppercase">Quantity</p>
                          <p className="text-sm font-bold text-gray-300">{req.quantity || "Negotiable"}</p>
                        </div>
                        <div>
                          <p className="text-[8px] font-bold text-gray-600 uppercase">Contract Value</p>
                          <p className="text-sm font-bold text-primary">{formatCurrency(req.totalAmount)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="px-8 py-4 bg-white/[0.02] border-t border-white/5 flex justify-between items-center bg-primary/[0.01]">
                      <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest truncate">{req.supplierId?.name || "Global Provider"}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <RequestTable
                requests={userRequests}
                formatCurrency={formatCurrency}
              />
            )}
          </div>
        )}

        {/* Supplier Info Modal */}
        {selectedSupplier && (
          <div className="fixed inset-0 z-[6000] bg-background/95 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card max-w-md w-full p-10 text-center animate-scale-in border-white/10 shadow-3xl bg-neutral-900 border-t-4 border-t-primary">
              <button onClick={() => setSelectedSupplier(null)} className="absolute top-6 right-6 text-foreground-muted hover:text-white transition-colors"><XMarkIcon className="w-6 h-6" /></button>
              <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center text-primary mx-auto mb-6 border border-primary/20 shadow-inner">
                <UserIcon className="w-10 h-10" />
              </div>
              <h2 className="text-3xl font-bold mb-4 tracking-tight">{selectedSupplier.name}</h2>
              <div className="space-y-4 mb-10 text-left bg-white/5 p-6 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3 text-sm text-gray-200 font-bold"><EnvelopeIcon className="w-5 h-5 text-primary/40" /> {selectedSupplier.email}</div>
                <div className="flex items-center gap-3 text-sm text-gray-200 font-bold"><PhoneIcon className="w-5 h-5 text-primary/40" /> {selectedSupplier.phone || "Request Contact"}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <a href={`tel:${selectedSupplier.phone}`} className="btn btn-primary py-4 font-bold text-xs shadow-xl shadow-primary/20 flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95"><PhoneIcon className="w-4 h-4" /> Call</a>
                <a href={`mailto:${selectedSupplier.email}`} className="btn btn-secondary py-4 font-bold text-xs flex items-center justify-center gap-2"><EnvelopeIcon className="w-4 h-4" /> Email</a>
              </div>
            </div>
          </div>
        )}

        {/* Purchase Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 z-[7000] bg-background/95 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card max-w-md w-full p-8 animate-scale-in border-white/10 bg-neutral-900 overflow-hidden relative">
              <div className="flex justify-between items-center mb-8 border-b border-white/5 pb-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <ClipboardDocumentCheckIcon className="w-6 h-6 text-primary" />
                  {isConfirming ? "Verify Details" : "Purchase Request"}
                </h2>
                <button onClick={() => setShowRequestModal(false)} className="text-foreground-muted hover:text-white transition-colors p-2 bg-white/5 rounded-xl"><XMarkIcon className="w-5 h-5" /></button>
              </div>

              {!isConfirming ? (
                <form onSubmit={(e) => { e.preventDefault(); setIsConfirming(true); }} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Request Date</label>
                      <div className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-gray-400 flex items-center gap-2">
                        <CalendarDaysIcon className="w-4 h-4 text-primary/60" />
                        {new Date().toLocaleDateString()}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Select Project</label>
                      <select required value={requestForm.projectId} onChange={e => setRequestForm({ ...requestForm, projectId: e.target.value })} className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none font-bold text-sm appearance-none">
                        <option value="" className="bg-gray-950">Select Destination Project</option>
                        {projects.map(p => <option key={p._id} value={p._id} className="bg-gray-950">{p.title || p.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Quantity</label>
                      <input required type="number" min="1" value={requestForm.quantity} onChange={e => handleQuantityChange(e.target.value)} className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none font-bold text-sm" placeholder="e.g. 50" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Total Amount (NPR)</label>
                      <div className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-primary flex items-center">
                        {formatCurrency(requestForm.totalAmount)}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
                    <p className="text-[9px] font-bold text-primary/70 uppercase tracking-widest mb-1">Requesting For</p>
                    <p className="text-sm font-bold text-white uppercase">{requestForm.materialName}</p>
                    <p className="text-[9px] text-foreground-muted mt-1 uppercase">Unit Rate: {formatCurrency(requestForm.unitPrice)}</p>
                  </div>
                  <button type="submit" className="btn btn-primary w-full py-5 font-bold uppercase tracking-widest text-xs shadow-xl shadow-primary/20 flex items-center justify-center gap-2">
                    Next: Verify Request
                  </button>
                </form>
              ) : (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-4">
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-[10px] font-bold text-foreground-muted uppercase">Material</span>
                      <span className="text-sm font-bold text-white uppercase">{requestForm.materialName}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-[10px] font-bold text-foreground-muted uppercase">Quantity</span>
                      <span className="text-sm font-bold text-white">{requestForm.quantity}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-[10px] font-bold text-foreground-muted uppercase">Unit Price</span>
                      <span className="text-sm font-bold text-gray-400">{formatCurrency(requestForm.unitPrice)}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <span className="text-[10px] font-bold text-foreground-muted uppercase">Order Date</span>
                      <span className="text-sm font-bold text-gray-400">{new Date().toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[10px] font-bold text-primary uppercase">Total Payable</span>
                      <span className="text-xl font-black text-primary">{formatCurrency(requestForm.totalAmount)}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl">
                    <ClipboardDocumentCheckIcon className="w-6 h-6 text-amber-500 shrink-0" />
                    <p className="text-[10px] font-medium text-amber-200 uppercase leading-relaxed">
                      By confirming, you are sending a binding procurement request to the supplier for the selected project.
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button onClick={() => setIsConfirming(false)} className="btn btn-secondary flex-1 py-4 font-bold text-xs uppercase">Edit</button>
                    <button
                      onClick={() => {
                        setShowRequestModal(false);
                        setIsPaymentModalOpen(true);
                      }}
                      disabled={requestLoading}
                      className="btn btn-primary flex-[2] py-4 font-bold text-xs uppercase shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
                    >
                      {requestLoading ? "Sending..." : "Confirm & Send"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Form Modal (Listing) */}
        {showFormModal && (
          <div className="fixed inset-0 z-[5000] bg-background/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card w-full max-w-2xl rounded-3xl border border-white/10 shadow-2xl animate-scale-in bg-neutral-900 max-h-[90vh] flex flex-col overflow-hidden">
              <div className="p-6 md:p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02] shrink-0">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold uppercase tracking-tight">{editingResource ? "Update Listing" : "New Price Listing"}</h2>
                  <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mt-1">Marketplace Registration</p>
                </div>
                <button className="p-2 md:p-3 text-foreground-muted hover:text-white hover:bg-white/10 rounded-xl transition-all" onClick={() => setShowFormModal(false)}><XMarkIcon className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmitListing} className="p-6 md:p-8 space-y-6 md:space-y-8 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 text-left">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Company</label>
                    <select required value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })} className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-bold text-xs appearance-none">
                      <option value="" className="bg-gray-950">Select Partner Company</option>
                      {companies.map(c => <option key={c._id} value={c._id} className="bg-gray-950">{c.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Material</label>
                    <select required value={form.materialId} onChange={e => setForm({ ...form, materialId: e.target.value })} className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-bold text-xs appearance-none">
                      <option value="" className="bg-gray-950">Select Material Product</option>
                      {materials.map(m => <option key={m._id} value={m._id} className="bg-gray-950">{m.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Your Price (NPR)</label>
                    <input required type="number" step="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none text-lg md:text-xl font-bold text-primary" placeholder="0.00" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted ml-1">Location</label>
                    <input required type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none text-[10px] sm:text-xs font-bold uppercase transition-all" placeholder="City Origin" />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 pt-4 shrink-0">
                  <button type="button" onClick={() => setShowFormModal(false)} className="btn btn-secondary flex-1 py-4 font-bold uppercase text-xs order-2 sm:order-1">Cancel</button>
                  <button type="submit" className="btn btn-primary flex-1 py-4 font-bold uppercase text-xs shadow-xl shadow-primary/20 order-1 sm:order-2">{editingResource ? "Update Sync" : "Sync to Market"}</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Payment Selection Modal */}
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onSelectMethod={handleSelectPaymentMethod}
          amount={requestForm.totalAmount}
          materialName={requestForm.materialName}
          loading={requestLoading}
        />
        {successMessage && (
          <SuccessNotification
            message={successMessage}
            onClose={() => setSuccessMessage("")}
          />
        )}
      </main>
    </div>
  );
};

// --- Sub-components ---

const RequestTable = ({ requests, formatCurrency }) => {
  const statusColor = (status) => {
    switch (status) {
      case "Approved": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "Rejected": return "text-rose-500 bg-rose-500/10 border-rose-500/20";
      default: return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    }
  };

  return (
    <div className="overflow-x-auto card p-0 border-white/5 shadow-2xl bg-neutral-900/40">
      <table className="w-full text-left border-collapse">
        <thead className="bg-white/[0.02] border-b border-white/5">
          <tr>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Material</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Project</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Supplier</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Date</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Quantity</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Total Value</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {requests.map((req) => (
            <tr key={req._id} className="group hover:bg-white/[0.01] transition-colors">
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                    <CubeIcon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-bold text-white uppercase">{req.material || "Bulk Order"}</span>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="text-xs font-medium text-gray-400">{req.projectId?.title || "Internal Asset"}</span>
              </td>
              <td className="px-6 py-4">
                <span className="text-xs font-medium text-gray-400 italic">{req.supplierId?.name || "Global Partner"}</span>
              </td>
              <td className="px-6 py-4 text-xs font-bold text-foreground-muted font-mono">
                {new Date(req.createdAt).toLocaleString()}
              </td>
              <td className="px-6 py-4 text-sm font-black text-gray-200">{req.quantity || "N/A"}</td>
              <td className="px-6 py-4 text-sm font-black text-primary">{formatCurrency(req.totalAmount)}</td>
              <td className="px-6 py-4">
                <span className={`px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${statusColor(req.status)}`}>
                  {req.status || 'Pending'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const MaterialComparisonCard = ({ material, suppliers, userSession, onViewSupplier, onEdit, onDelete, formatCurrency, onRequest }) => {
  const cheapest = [...suppliers].sort((a, b) => a.price - b.price)[0];

  return (
    <div className="card p-0 overflow-hidden border-white/5 hover:border-primary/20 transition-all bg-neutral-900/40 flex flex-col h-full text-left shadow-2xl relative">
      <div className="p-8 border-b border-white/5 bg-white/[0.01]">
        <div className="flex justify-between items-start mb-6">
          <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-inner group-hover:scale-110 transition-transform">
            <CubeIcon className="w-9 h-9" />
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-widest text-foreground-muted">Market Start Price</span>
            <p className="text-3xl font-black text-white">{formatCurrency(cheapest.price)}</p>
          </div>
        </div>
        <div>
          <h3 className="text-3xl font-black tracking-tight text-white mb-1 uppercase line-clamp-1">{material?.name || "Unknown Product"}</h3>
          <p className="text-xs font-bold text-foreground-muted uppercase tracking-widest flex items-center gap-2">
            <GlobeAltIcon className="w-4 h-4" /> Global Sourcing • <span className="text-primary/70">{material?.unit || "Unit"}</span>
          </p>
        </div>
      </div>

      <div className="flex-1">
        <div className="px-8 py-4 bg-white/[0.02] border-b border-white/5 flex justify-between items-center text-[9px] font-bold text-gray-600 uppercase tracking-widest">
          <span>Verified Quotations ({suppliers.length})</span>
          <div className="flex items-center gap-12 mr-2">
            <span>Provider</span>
            <span>Unit Rate</span>
          </div>
        </div>
        <div className="divide-y divide-white/5">
          {suppliers.sort((a, b) => a.price - b.price).map(s => {
            const isCheapest = s._id === cheapest._id;
            const isOwn = s.supplierId?._id === userSession?._id;

            return (
              <div key={s._id} className={`p-6 flex items-center justify-between group/row hover:bg-primary/[0.02] transition-colors ${isOwn ? 'bg-primary/5' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-white/5 flex items-center justify-center text-foreground-muted border border-white/10 group-hover/row:border-primary/40 group-hover/row:text-primary transition-all">
                    <BuildingOfficeIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-gray-200 group-hover/row:text-primary transition-colors cursor-pointer" onClick={() => onViewSupplier(s.supplierId)}>{s.supplierId?.name || "Global Partner"}</p>
                      {isCheapest && <span className="text-[8px] font-black uppercase bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded border border-emerald-500/20">Lowest</span>}
                    </div>
                    <p className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-tighter flex items-center gap-1 mt-1 opacity-70">
                      <MapPinIcon className="w-3 h-3 text-primary/40" /> {s.location}
                    </p>
                  </div>
                </div>
                <div className="text-right flex items-center gap-6">
                  <div className="text-right">
                    <p className={`text-lg font-black ${isCheapest ? 'text-emerald-500' : 'text-white'}`}>{formatCurrency(s.price)}</p>
                    <p className="text-[9px] font-bold text-gray-600 uppercase tracking-tighter transition-all group-hover/row:text-gray-400">Fixed Market Rate</p>
                  </div>
                  <div className="flex gap-2">
                    {isOwn ? (
                      <div className="flex gap-1">
                        <button onClick={() => onEdit(s)} className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-all"><PencilIcon className="w-4 h-4" /></button>
                        <button onClick={() => onDelete(s._id)} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"><TrashIcon className="w-4 h-4" /></button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onRequest(s)}
                        className="btn btn-secondary py-2 px-3 text-[9px] font-black uppercase tracking-widest lg:opacity-0 lg:group-hover/row:opacity-100 transition-all border-primary/20 hover:bg-primary hover:text-white"
                      >
                        Request
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GlobalResources;
