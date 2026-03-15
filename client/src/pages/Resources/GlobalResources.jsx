import React, { useEffect, useState, useCallback, useContext, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getCompanies,
  getGlobalResources,
  createPrice,
  updatePrice,
  deletePrice,
  getMaterials,
} from "../../services/resourceService.js";
import { createPurchaseRequest, getProjects, getPurchaseRequests, initiateKhaltiPayment, updatePurchaseRequest } from "../../services/dashboardService.js";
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
  const [activeStats, setActiveStats] = useState({ totalMaterials: 0, totalListings: 0, uniqueSuppliers: 0, avgPrice: 0 });

  // Purchase Request State
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [requestForm, setRequestForm] = useState({
    projectId: "",
    materialId: "",
    materialName: "",
    quantity: "",
    totalAmount: 0,
    supplierId: "",
    unitPrice: 0
  });
  const [requestLoading, setRequestLoading] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedRequestForPayment, setSelectedRequestForPayment] = useState(null);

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
    const totalMaterials = new Set(resources.map(r => r.materialId?._id)).size;
    const totalListings = resources.length;
    const uniqueSuppliers = new Set(resources.map(r => r.supplierId?._id)).size;
    const priceSum = resources.reduce((sum, r) => sum + (r.price || 0), 0);
    const avgPrice = totalListings > 0 ? priceSum / totalListings : 0;
    setActiveStats({ totalMaterials, totalListings, uniqueSuppliers, avgPrice });
  }, [resources]);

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

  const handleCreateRequest = async () => {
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
        materialId: requestForm.materialId,
        quantity: requestForm.quantity,
        totalAmount: requestForm.totalAmount,
        requesterId: user?._id,
        status: "Pending",
        paymentMethod: "None",
        paymentStatus: "Unpaid"
      });

      if (res.error) throw new Error(res.error);

      setSuccessMessage(`Order for ${requestForm.quantity} units of ${requestForm.materialName} has been sent! Status is Pending.`);

      setShowRequestModal(false);
      setIsConfirming(false);
      fetchRequests();

      // Optionally redirect to "My Requests" tab
      setActiveTab("requests");
    } catch (err) {
      setError(err.message || "Failed to send the purchase request.");
    } finally {
      setRequestLoading(false);
    }
  };

  const handleSelectPaymentMethod = async (method) => {
    if (!selectedRequestForPayment) return;

    setRequestLoading(true);
    try {
      if (method === "Khalti") {
        const payRes = await initiateKhaltiPayment(token, selectedRequestForPayment._id);
        if (payRes.payment_url) {
          window.location.href = payRes.payment_url;
          return;
        }
      } else if (method === "Cash") {
        // Mark as paid via Cash
        const res = await updatePurchaseRequest(token, selectedRequestForPayment._id, {
          paymentMethod: "Cash",
          paymentStatus: "Paid"
        });
        if (res.error) throw new Error(res.error);

        setSuccessMessage("Cash payment confirmed! Material will be added to project inventory.");
        setIsPaymentModalOpen(false);
        fetchRequests();
      }
    } catch (err) {
      setError(err.message || "Payment initiation failed.");
    } finally {
      setRequestLoading(false);
    }
  };

  const handleOpenPaymentModal = (req) => {
    setSelectedRequestForPayment(req);
    setIsPaymentModalOpen(true);
  };

  const openRequestModal = (supplierId, materialName, unitPrice, materialId) => {
    setRequestForm(prev => ({
      ...prev,
      supplierId,
      materialId,
      materialName,
      unitPrice,
      totalAmount: 0,
      quantity: ""
    }));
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
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-2 h-6 bg-primary rounded-full" />
                <h1 className="text-3xl lg:text-4xl font-black tracking-tight">
                  {activeTab === 'marketplace' ? 'Global Inventory' : 'My Requests'}
                </h1>
                {activeTab === 'marketplace' && (
                  <span className="text-[10px] font-black bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-full uppercase tracking-widest ml-1">
                    {sortedGroupedArray.length} Products
                  </span>
                )}
                {activeTab === 'requests' && userRequests.length > 0 && (
                  <span className="text-[10px] font-black bg-white/5 text-foreground-muted border border-white/10 px-2.5 py-1 rounded-full uppercase tracking-widest ml-1">
                    {userRequests.length} Orders
                  </span>
                )}
              </div>
              <p className="text-foreground-muted text-sm font-medium pl-5">
                {activeTab === 'marketplace'
                  ? 'Browse verified supplier listings and send procurement requests'
                  : 'Track approval status and payment progress of your orders'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 gap-1">
                <button
                  onClick={() => setActiveTab("marketplace")}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'marketplace' ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                >
                  <GlobeAltIcon className="w-3.5 h-3.5" /> Marketplace
                </button>
                <button
                  onClick={() => setActiveTab("requests")}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'requests' ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                >
                  <TruckIcon className="w-3.5 h-3.5" /> My Orders
                  {userRequests.length > 0 && (
                    <span className={`w-4 h-4 rounded-full text-[8px] font-black flex items-center justify-center ${activeTab === 'requests' ? 'bg-white/20 text-white' : 'bg-primary/20 text-primary'}`}>
                      {userRequests.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'requests' && (
                <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 gap-1">
                  <button
                    onClick={() => setViewMode("card")}
                    className={`p-2.5 rounded-xl transition-all ${viewMode === 'card' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                    title="Card View"
                  >
                    <Squares2X2Icon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("table")}
                    className={`p-2.5 rounded-xl transition-all ${viewMode === 'table' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                    title="Table View"
                  >
                    <ListBulletIcon className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {activeTab === 'marketplace' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 animate-fade-in">
              <StatCard label="Total Materials" value={activeStats.totalMaterials} icon={<CubeIcon />} color="text-primary" bg="bg-primary/5" />
              <StatCard label="Market Listings" value={activeStats.totalListings} icon={<ListBulletIcon />} color="text-emerald-500" bg="bg-emerald-500/5" />
              <StatCard label="Global Suppliers" value={activeStats.uniqueSuppliers} icon={<BuildingOfficeIcon />} color="text-blue-500" bg="bg-blue-500/5" />
              <StatCard label="Avg. Market Rate" value={formatCurrency(activeStats.avgPrice)} icon={<CurrencyDollarIcon />} color="text-amber-500" bg="bg-amber-500/5" />
            </div>
          )}

          {activeTab === 'marketplace' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
              {/* Search Bar */}
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by material, supplier, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-white transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filter Toggle */}
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`flex items-center gap-2 px-5 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest border transition-all ${showAdvancedFilters
                    ? 'bg-primary/10 border-primary/40 text-primary'
                    : 'bg-white/5 border-white/10 text-foreground-muted hover:text-white hover:border-white/20'
                  }`}
              >
                <FunnelIcon className="w-4 h-4" />
                Filters
                {(filterCompany || filterMaterial || filterLocation || maxPrice) && (
                  <span className="w-2 h-2 rounded-full bg-primary" />
                )}
              </button>

              {/* Add Listing (Supplier Only) */}
              {user?.role === "supplier" && (
                <button
                  onClick={() => { setEditingResource(null); setForm({ companyId: "", materialId: "", price: "", location: "" }); setShowFormModal(true); }}
                  className="btn btn-primary px-6 py-3.5 text-sm font-bold shadow-xl shadow-primary/20 flex items-center gap-2 whitespace-nowrap"
                >
                  <PlusIcon className="w-4 h-4" /> Add Listing
                </button>
              )}
            </div>
          )}

          {/* Advanced Filters Panel */}
          {activeTab === 'marketplace' && showAdvancedFilters && (
            <div className="card p-6 bg-white/[0.02] border border-white/5 rounded-2xl mb-8 animate-slide-down">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest">Advanced Filters</p>
                {(filterCompany || filterMaterial || filterLocation || maxPrice) && (
                  <button
                    onClick={() => { setFilterCompany(''); setFilterMaterial(''); setFilterLocation(''); setMaxPrice(''); }}
                    className="text-[10px] font-black text-rose-400 hover:text-rose-300 uppercase tracking-widest transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">Company</label>
                  <select value={filterCompany} onChange={e => setFilterCompany(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-xs font-bold appearance-none cursor-pointer transition-all">
                    <option value="" className="bg-gray-950">All Companies</option>
                    {companies.map(c => <option key={c._id} value={c._id} className="bg-gray-950">{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">Material</label>
                  <select value={filterMaterial} onChange={e => setFilterMaterial(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-xs font-bold appearance-none cursor-pointer transition-all">
                    <option value="" className="bg-gray-950">All Materials</option>
                    {materials.map(m => <option key={m._id} value={m._id} className="bg-gray-950">{m.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Kathmandu"
                    value={filterLocation}
                    onChange={e => setFilterLocation(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-xs font-bold transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-foreground-muted uppercase tracking-widest">Max Budget (NPR)</label>
                  <input
                    type="number"
                    placeholder="No limit"
                    value={maxPrice}
                    onChange={e => setMaxPrice(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-primary outline-none text-xs font-bold transition-all"
                  />
                </div>
              </div>
            </div>
          )}
        </header>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}
        {loading && <Loading message="Syncing Smart Inventory..." />}

        {/* Main Content Area */}
        {activeTab === 'marketplace' ? (
          <div className="animate-fade-in">
            {sortedGroupedArray.length === 0 ? (
              <div className="py-32 card border-dashed border-white/10 text-center bg-white/[0.01] rounded-3xl flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-gray-600 border border-white/10">
                  <CubeIcon className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-300">No materials found</h3>
                  <p className="text-sm text-foreground-muted mt-1">
                    {searchQuery ? `No results for "${searchQuery}" — try clearing filters` : 'The marketplace is empty'}
                  </p>
                </div>
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(''); setFilterCompany(''); setFilterMaterial(''); setFilterLocation(''); setMaxPrice(''); }} className="btn btn-secondary text-xs font-bold px-5 py-2.5">
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {sortedGroupedArray.map(group => (
                  <MaterialComparisonCard
                    key={group.material?._id}
                    material={group.material}
                    suppliers={group.suppliers}
                    userSession={user}
                    onViewSupplier={setSelectedSupplier}
                    onEdit={(r) => { setEditingResource(r); setForm({ companyId: r.companyId?._id || "", materialId: r.materialId?._id || "", price: r.price || "", location: r.location || "" }); setShowFormModal(true); }}
                    onDelete={(id) => { if (window.confirm("Delete listing?")) deletePrice(id, token).then(() => fetchData()); }}
                    formatCurrency={formatCurrency}
                    onRequest={(s) => openRequestModal(s.supplierId?._id, group.material?.name, s.price, group.material?._id)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="animate-fade-in">
            {userRequests.length === 0 ? (
              <div className="py-32 card border-dashed border-white/10 text-center bg-white/[0.01] rounded-3xl flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-gray-600 border border-white/10">
                  <TruckIcon className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-300">No purchase requests yet</h3>
                  <p className="text-sm text-foreground-muted mt-1">Browse the Marketplace and send a request to get started</p>
                </div>
                <button onClick={() => setActiveTab('marketplace')} className="btn btn-primary text-xs font-bold px-5 py-2.5 flex items-center gap-2">
                  <GlobeAltIcon className="w-4 h-4" /> Go to Marketplace
                </button>
              </div>
            ) : viewMode === 'card' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userRequests.map((req) => (
                  <div key={req._id} className="card p-0 overflow-hidden border-white/5 hover:border-primary/30 group transition-all bg-neutral-900/40 text-left shadow-xl flex flex-col h-full">
                    <div className="p-6 space-y-5 flex-1">
                      <div className="flex justify-between items-start">
                        <div className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center text-primary border border-white/10 group-hover:bg-primary/10 transition-all">
                          <TruckIcon className="w-5 h-5" />
                        </div>
                        <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${req.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            req.status === 'Rejected' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                              'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          }`}>
                          {req.status || 'Pending'}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white uppercase leading-tight line-clamp-1">{req.material || "Bulk Order"}</h3>
                        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest flex items-center gap-1.5 mt-1">
                          <BuildingOfficeIcon className="w-3 h-3" /> {req.projectId?.title || "Internal Asset"}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/5">
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-center">
                          <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest mb-1">Qty</p>
                          <p className="text-sm font-black text-gray-200">{req.quantity || "N/A"}</p>
                        </div>
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 text-center">
                          <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest mb-1">Total</p>
                          <p className="text-sm font-black text-primary">{formatCurrency(req.totalAmount)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="px-6 py-3.5 bg-white/[0.02] border-t border-white/5 flex justify-between items-center">
                      <div>
                        <p className="text-[9px] font-black text-gray-300 uppercase tracking-widest">{req.supplierId?.name || "Global Partner"}</p>
                        <div className="flex items-center gap-1 text-[7px] font-bold text-foreground-muted uppercase mt-0.5">
                          <CalendarDaysIcon className="w-2.5 h-2.5" /> {new Date(req.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div>
                        {req.status === "Approved" && req.paymentStatus !== "Paid" && (
                          <button
                            onClick={() => handleOpenPaymentModal(req)}
                            className="btn btn-primary py-2 px-4 text-[9px] font-black uppercase tracking-widest"
                          >
                            Pay Now
                          </button>
                        )}
                        {req.paymentStatus === "Paid" && (
                          <div className="flex items-center gap-1.5 text-emerald-500 bg-emerald-500/5 px-2 py-1 rounded-lg border border-emerald-500/10">
                            <ClipboardDocumentCheckIcon className="w-3.5 h-3.5" />
                            <span className="text-[8px] font-black uppercase tracking-widest">Paid</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <RequestTable
                requests={userRequests}
                formatCurrency={formatCurrency}
                onPay={handleOpenPaymentModal}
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
                      onClick={handleCreateRequest}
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
          amount={selectedRequestForPayment?.totalAmount || 0}
          materialName={selectedRequestForPayment?.material || "Resource"}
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

const StatCard = ({ label, value, icon, color, bg }) => (
  <div className={`card ${bg} border border-white/5 p-8 flex flex-col gap-2 relative overflow-hidden group hover:border-primary/30 transition-all text-left`}>
    <div className={`text-2xl font-bold ${color} z-10 animate-fade-in`}>{value}</div>
    <div className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest z-10">{label}</div>
    <div className={`absolute -right-4 -bottom-4 text-7xl opacity-5 transform group-hover:scale-110 transition-transform ${color}`}>
      {icon}
    </div>
  </div>
);

const RequestTable = ({ requests, formatCurrency, onPay }) => {
  const statusColor = (status) => {
    switch (status) {
      case "Approved": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "Rejected": return "text-rose-500 bg-rose-500/10 border-rose-500/20";
      default: return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    }
  };
  const paymentColor = (status) => {
    switch (status) {
      case "Paid": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "Pending Verification": return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      default: return "text-gray-400 bg-white/5 border-white/10";
    }
  };

  return (
    <div className="overflow-x-auto card p-0 border-white/5 shadow-2xl bg-neutral-900/50 text-left rounded-3xl overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-white/5 border-b border-white/10">
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Material</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Project</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Supplier</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Qty</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Total</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Status</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted">Payment</th>
            <th className="px-8 py-5 text-[9px] font-black uppercase tracking-[0.15em] text-foreground-muted text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {requests.map((req) => (
            <tr key={req._id} className="group hover:bg-primary/[0.02] transition-colors duration-200">
              <td className="px-8 py-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 group-hover:bg-primary/20 group-hover:scale-110 transition-all">
                    <TruckIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-white uppercase leading-tight">{req.material || "Bulk Order"}</p>
                    <p className="text-[8px] font-bold text-foreground-muted uppercase tracking-widest mt-0.5">{new Date(req.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </td>
              <td className="px-8 py-5">
                <div className="flex items-center gap-2">
                  <BuildingOfficeIcon className="w-3.5 h-3.5 text-primary/40 flex-shrink-0" />
                  <span className="text-xs font-bold text-gray-300 uppercase line-clamp-1">{req.projectId?.title || "Internal"}</span>
                </div>
              </td>
              <td className="px-8 py-5">
                <span className="text-xs font-bold text-gray-400">{req.supplierId?.name || "Global Partner"}</span>
              </td>
              <td className="px-8 py-5">
                <span className="text-sm font-black text-white">{req.quantity || "N/A"}</span>
              </td>
              <td className="px-8 py-5">
                <span className="text-sm font-black text-primary">{formatCurrency(req.totalAmount)}</span>
              </td>
              <td className="px-8 py-5">
                <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border inline-block ${statusColor(req.status)}`}>
                  {req.status || 'Pending'}
                </span>
              </td>
              <td className="px-8 py-5">
                <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border inline-block ${paymentColor(req.paymentStatus)}`}>
                  {req.paymentStatus || 'Unpaid'}
                </span>
              </td>
              <td className="px-8 py-5 text-right">
                {req.status === "Approved" && req.paymentStatus !== "Paid" && (
                  <button
                    onClick={() => onPay(req)}
                    className="btn btn-primary py-2 px-5 text-[9px] font-black uppercase tracking-widest shadow-xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all"
                  >
                    Pay Now
                  </button>
                )}
                {req.paymentStatus === "Paid" && (
                  <div className="flex items-center justify-end gap-1.5 text-emerald-500">
                    <ClipboardDocumentCheckIcon className="w-4 h-4" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Purchased</span>
                  </div>
                )}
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
    <div className="card p-0 overflow-hidden border-white/5 hover:border-primary/20 transition-all bg-neutral-900/60 flex flex-col h-full text-left shadow-2xl relative group">
      <div className="p-10 border-b border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl -mr-10 -mt-10 group-hover:bg-primary/20 transition-all"></div>
        <div className="flex justify-between items-start mb-8 relative z-10">
          <div className="w-20 h-20 rounded-[2.5rem] bg-stone-900 flex items-center justify-center text-primary border border-white/10 shadow-2xl group-hover:rotate-6 transition-transform duration-500">
            <CubeIcon className="w-10 h-10" />
          </div>
          <div className="text-right">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary/60">Starting From</span>
            <p className="text-4xl font-black text-white tracking-tighter mt-1">{formatCurrency(cheapest.price)}</p>
            <p className="text-[9px] font-bold text-foreground-muted uppercase mt-1">Avg. Market Response</p>
          </div>
        </div>
        <div className="relative z-10">
          <h3 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase line-clamp-1 group-hover:text-primary transition-colors">{material?.name || "Unknown Product"}</h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-black text-foreground-muted uppercase tracking-widest border border-white/5 flex items-center gap-2">
              <GlobeAltIcon className="w-3.5 h-3.5" /> Marketplace
            </span>
            <span className="px-3 py-1 bg-primary/10 rounded-full text-[10px] font-black text-primary uppercase tracking-widest border border-primary/10">
              {material?.unit || "Unit"}
            </span>
            <span className="px-3 py-1 bg-emerald-500/10 rounded-full text-[10px] font-black text-emerald-500 uppercase tracking-widest border border-emerald-500/10">
              {suppliers.length} Offers
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 divide-y divide-white/[0.04]">
        <div className="px-8 py-4 bg-white/[0.02] flex justify-between items-center text-[9px] font-black text-foreground-muted uppercase tracking-[0.15em]">
          <span>Verified Quotations</span>
          <div className="flex items-center gap-14 pr-1">
            <span>Provider</span>
            <span>Unit Rate</span>
          </div>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {suppliers.sort((a, b) => a.price - b.price).map(s => {
            const isCheapest = s._id === cheapest._id;
            const isOwn = s.supplierId?._id === userSession?._id;

            return (
              <div key={s._id} className={`px-8 py-5 flex items-center justify-between group/row hover:bg-primary/[0.03] transition-colors ${isOwn ? 'bg-primary/[0.04] border-l-2 border-primary' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${isCheapest ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-white/5 border-white/10 text-foreground-muted group-hover/row:border-primary/30 group-hover/row:text-primary'}`}>
                    <BuildingOfficeIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p
                        className="text-sm font-bold text-gray-200 group-hover/row:text-primary transition-colors cursor-pointer hover:underline"
                        onClick={() => onViewSupplier(s.supplierId)}
                      >
                        {s.supplierId?.name || "Global Partner"}
                      </p>
                      {isCheapest && (
                        <span className="text-[7px] font-black uppercase bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full border border-emerald-500/20 tracking-widest">
                          Best Deal
                        </span>
                      )}
                      {isOwn && (
                        <span className="text-[7px] font-black uppercase bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 tracking-widest">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                      <MapPinIcon className="w-2.5 h-2.5 text-primary/30" /> {s.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right min-w-[110px]">
                    <p className={`text-xl font-black tracking-tighter ${isCheapest ? 'text-emerald-500' : 'text-white'}`}>{formatCurrency(s.price)}</p>
                    <p className="text-[8px] font-bold text-gray-600 uppercase tracking-widest mt-0.5 group-hover/row:text-gray-400 transition-all">Per Unit</p>
                  </div>
                  <div className="flex gap-1.5">
                    {isOwn ? (
                      <div className="flex gap-1">
                        <button onClick={() => onEdit(s)} className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-all" title="Edit Listing">
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button onClick={() => onDelete(s._id)} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all" title="Remove Listing">
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onRequest(s)}
                        className="btn btn-secondary py-2.5 px-5 text-[9px] font-black uppercase tracking-widest lg:opacity-0 lg:group-hover/row:opacity-100 transition-all border-primary/20 hover:bg-primary hover:text-white shadow-lg hover:shadow-primary/20"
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
