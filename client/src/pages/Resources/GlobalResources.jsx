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
import { getProjects, getPurchaseRequests, updatePurchaseRequest, createPurchaseRequest } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import RatesDashboard from "../Rates/RatesDashboard.jsx";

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
  Squares2X2Icon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  BanknotesIcon,
  ShieldCheckIcon,
  StarIcon,
  DocumentTextIcon,
  PaperAirplaneIcon
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import { Send } from "lucide-react";

const GlobalResources = () => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");
  const location = useLocation();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [activeTab, setActiveTab] = useState("marketplace");
  const [viewMode, setViewMode] = useState("table");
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

  const [searchQuery, setSearchQuery] = useState("");
  const [filterCompany, setFilterCompany] = useState("");
  const [filterMaterial, setFilterMaterial] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [sortBy, setSortBy] = useState("price_asc");

  const fetchRequests = useCallback(async () => {
    try {
      const res = await getPurchaseRequests(token);
      const rArr = Array.isArray(res) ? res : (res.purchaseRequests || []);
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

      const pList = projectsRes.data || projectsRes.projects || projectsRes || [];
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
      setActiveTab("requests");
    } catch (err) {
      setError(err.message || "Failed to send the purchase request.");
    } finally {
      setRequestLoading(false);
    }
  };

  const handleOpenPaymentModal = (req) => {
    navigate(`/dashboard/checkout/${req._id}`, { state: { request: req } });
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

  const sortedResources = [...filteredResources].sort((a, b) => {
    switch (sortBy) {
      case "price_asc": return a.price - b.price;
      case "price_desc": return b.price - a.price;
      case "location_asc": return (a.location || "").localeCompare(b.location || "");
      default: return 0;
    }
  });

  const groupedResources = sortedResources.reduce((acc, resource) => {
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

  const getStatusConfig = (status) => {
    switch (status) {
      case "Approved": return { color: "emerald", icon: CheckCircleIcon, label: "Approved" };
      case "Rejected": return { color: "rose", icon: XCircleIcon, label: "Rejected" };
      default: return { color: "amber", icon: ClockIcon, label: "Pending" };
    }
  };

  const getPaymentConfig = (status) => {
    switch (status) {
      case "Paid": return { color: "emerald", icon: CheckCircleIcon, label: "Paid" };
      case "Pending Verification": return { color: "blue", icon: ClockIcon, label: "Verifying" };
      default: return { color: "slate", icon: ClockIcon, label: "Unpaid" };
    }
  };

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/95">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10">
        {/* Header Section with Glassmorphism */}
        <header className="mb-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-1.5 h-8 bg-gradient-to-b from-primary to-primary/40 rounded-full" />
                <h1 className="text-3xl lg:text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                  {activeTab === 'marketplace' ? 'Material Marketplace' : 'Purchase Requests'}
                </h1>
                {activeTab === 'marketplace' && (
                  <span className="text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full tracking-wide ml-2">
                    {sortedGroupedArray.length} Products
                  </span>
                )}
              </div>
              <p className="text-foreground-muted text-sm pl-5 border-l-2 border-primary/20">
                {activeTab === 'marketplace'
                  ? 'Discover and compare verified supplier offers for your procurement needs'
                  : 'Track order status, manage payments, and view your procurement history'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex bg-card/50 backdrop-blur-sm p-1 rounded-xl border border-border/50 shadow-sm">
                <button
                  onClick={() => setActiveTab("marketplace")}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-all duration-200 flex items-center gap-2 ${activeTab === 'marketplace'
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                    : 'text-foreground-muted hover:text-foreground hover:bg-foreground/5'
                    }`}
                >
                  <GlobeAltIcon className="w-4 h-4" />
                  Browse
                </button>
                <button
                  onClick={() => setActiveTab("requests")}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-all duration-200 flex items-center gap-2 ${activeTab === 'requests'
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                    : 'text-foreground-muted hover:text-foreground hover:bg-foreground/5'
                    }`}
                >
                  <TruckIcon className="w-4 h-4" />
                  My Orders
                  {userRequests.length > 0 && (
                    <span className={`ml-1.5 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${activeTab === 'requests' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-primary/20 text-primary'}`}>
                      {userRequests.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("rates")}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-all duration-200 flex items-center gap-2 ${activeTab === 'rates'
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                    : 'text-foreground-muted hover:text-foreground hover:bg-foreground/5'
                    }`}
                >
                  <ListBulletIcon className="w-4 h-4" />
                  Rates Framework
                </button>
              </div>

              {activeTab === 'requests' && (
                <div className="flex bg-card/50 backdrop-blur-sm p-1 rounded-xl border border-border/50 gap-1">
                  <button
                    onClick={() => setViewMode("card")}
                    className={`p-2 rounded-lg transition-all duration-200 ${viewMode === 'card' ? 'bg-primary text-primary-foreground shadow-md' : 'text-foreground-muted hover:text-foreground'}`}
                    title="Card View"
                  >
                    <Squares2X2Icon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("table")}
                    className={`p-2 rounded-lg transition-all duration-200 ${viewMode === 'table' ? 'bg-primary text-primary-foreground shadow-md' : 'text-foreground-muted hover:text-foreground'}`}
                    title="Table View"
                  >
                    <ListBulletIcon className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Enhanced Stats Cards */}
          {activeTab === 'marketplace' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              <div className="bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/50 p-5 shadow-lg backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-foreground-muted text-xs font-medium uppercase tracking-wide">Materials</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{activeStats.totalMaterials}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <CubeIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/50 p-5 shadow-lg backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-foreground-muted text-xs font-medium uppercase tracking-wide">Listings</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{activeStats.totalListings}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <DocumentTextIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/50 p-5 shadow-lg backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-foreground-muted text-xs font-medium uppercase tracking-wide">Suppliers</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{activeStats.uniqueSuppliers}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <BuildingOfficeIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card to-card/80 rounded-2xl border border-border/50 p-5 shadow-lg backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-foreground-muted text-xs font-medium uppercase tracking-wide">Avg. Price</p>
                    <p className="text-2xl font-bold text-primary mt-1">{formatCurrency(activeStats.avgPrice)}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                    <BanknotesIcon className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Search and Filters */}
          {activeTab === 'marketplace' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted" />
                  <input
                    type="text"
                    placeholder="Search materials, suppliers, or locations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-10 py-3 bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-foreground/5 transition-colors"
                    >
                      <XMarkIcon className="w-4 h-4 text-foreground-muted" />
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-4 py-3 bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl text-sm font-medium focus:border-primary outline-none cursor-pointer"
                  >
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="location_asc">Location: A to Z</option>
                  </select>

                  <button
                    onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${showAdvancedFilters
                      ? 'bg-primary/10 border border-primary/30 text-primary'
                      : 'bg-card/50 backdrop-blur-sm border border-border/50 text-foreground-muted hover:text-foreground'
                      }`}
                  >
                    <FunnelIcon className="w-4 h-4" />
                    Filters
                    {(filterCompany || filterMaterial || filterLocation || maxPrice) && (
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                  </button>

                  {user?.role === "supplier" && (
                    <button
                      onClick={() => { setEditingResource(null); setForm({ companyId: "", materialId: "", price: "", location: "" }); setShowFormModal(true); }}
                      className="btn btn-primary px-5 py-3 text-sm font-semibold shadow-lg shadow-primary/20 flex items-center gap-2 whitespace-nowrap"
                    >
                      <PlusIcon className="w-4 h-4" />
                      Add Listing
                    </button>
                  )}
                </div>
              </div>

              {/* Advanced Filters Panel */}
              {showAdvancedFilters && (
                <div className="bg-card/30 backdrop-blur-sm border border-border/50 rounded-xl p-5 animate-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-semibold text-foreground-muted uppercase tracking-wide">Advanced Filters</p>
                    {(filterCompany || filterMaterial || filterLocation || maxPrice) && (
                      <button
                        onClick={() => { setFilterCompany(''); setFilterMaterial(''); setFilterLocation(''); setMaxPrice(''); }}
                        className="text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-[10px] font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Company</label>
                      <select value={filterCompany} onChange={e => setFilterCompany(e.target.value)} className="w-full px-4 py-2.5 bg-card/50 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                        <option value="">All Companies</option>
                        {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Material</label>
                      <select value={filterMaterial} onChange={e => setFilterMaterial(e.target.value)} className="w-full px-4 py-2.5 bg-card/50 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                        <option value="">All Materials</option>
                        {materials.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Location</label>
                      <input
                        type="text"
                        placeholder="e.g., Kathmandu"
                        value={filterLocation}
                        onChange={e => setFilterLocation(e.target.value)}
                        className="w-full px-4 py-2.5 bg-card/50 border border-border/50 rounded-lg focus:border-primary outline-none text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Max Price (NPR)</label>
                      <input
                        type="number"
                        placeholder="No limit"
                        value={maxPrice}
                        onChange={e => setMaxPrice(e.target.value)}
                        className="w-full px-4 py-2.5 bg-card/50 border border-border/50 rounded-lg focus:border-primary outline-none text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Notification Components */}
        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}
        {loading && <Loading message="Loading marketplace..." />}

        {/* Main Content */}
        {activeTab === 'rates' ? (
          <div className="animate-in fade-in duration-300">
            <RatesDashboard />
          </div>
        ) : activeTab === 'marketplace' ? (
          <div className="animate-in fade-in duration-300">
            {sortedGroupedArray.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-20 h-20 mx-auto bg-card/50 rounded-2xl flex items-center justify-center border border-border/50 mb-4">
                  <CubeIcon className="w-10 h-10 text-foreground-muted" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No materials found</h3>
                <p className="text-sm text-foreground-muted mt-1">
                  {searchQuery ? `No results for "${searchQuery}"` : 'The marketplace is currently empty'}
                </p>
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(''); setFilterCompany(''); setFilterMaterial(''); setFilterLocation(''); setMaxPrice(''); }} className="btn btn-secondary text-sm mt-4">
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {sortedGroupedArray.map(group => (
                  <MaterialComparisonCard
                    key={group.material?._id}
                    material={group.material}
                    suppliers={group.suppliers}
                    userSession={user}
                    onViewSupplier={setSelectedSupplier}
                    onEdit={(r) => { setEditingResource(r); setForm({ companyId: r.companyId?._id || "", materialId: r.materialId?._id || "", price: r.price || "", location: r.location || "" }); setShowFormModal(true); }}
                    onDelete={(id) => { if (window.confirm("Delete this listing?")) deletePrice(id, token).then(() => fetchData()); }}
                    formatCurrency={formatCurrency}
                    onRequest={(s) => openRequestModal(s.supplierId?._id, group.material?.name, s.price, group.material?._id)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="animate-in fade-in duration-300">
            {userRequests.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-20 h-20 mx-auto bg-card/50 rounded-2xl flex items-center justify-center border border-border/50 mb-4">
                  <TruckIcon className="w-10 h-10 text-foreground-muted" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">No purchase requests yet</h3>
                <p className="text-sm text-foreground-muted mt-1">Browse the marketplace to start your procurement journey</p>
                <button onClick={() => setActiveTab('marketplace')} className="btn btn-primary text-sm mt-4 flex items-center gap-2 mx-auto">
                  <GlobeAltIcon className="w-4 h-4" />
                  Explore Marketplace
                </button>
              </div>
            ) : viewMode === 'card' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {userRequests.map((req) => {
                  const StatusIcon = getStatusConfig(req.status).icon;
                  const statusColor = getStatusConfig(req.status).color;
                  const PaymentIcon = getPaymentConfig(req.paymentStatus).icon;
                  const paymentColor = getPaymentConfig(req.paymentStatus).color;

                  return (
                    <div key={req._id} className="bg-card/50 backdrop-blur-sm rounded-xl border border-border/50 overflow-hidden hover:border-primary/30 transition-all duration-200 shadow-lg">
                      <div className="p-5">
                        <div className="flex justify-between items-start mb-4">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <TruckIcon className="w-5 h-5 text-primary" />
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-${statusColor}-500/10 text-${statusColor}-500 border border-${statusColor}-500/20`}>
                            <StatusIcon className="w-3 h-3 inline mr-1" />
                            {req.status || 'Pending'}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-foreground mb-1 line-clamp-1">{req.material || "Bulk Order"}</h3>
                        <p className="text-xs text-foreground-muted flex items-center gap-1 mb-4">
                          <BuildingOfficeIcon className="w-3.5 h-3.5" />
                          {req.projectId?.title || "Internal Project"}
                        </p>

                        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/50">
                          <div className="bg-foreground/5 rounded-lg p-2 text-center">
                            <p className="text-[10px] font-medium text-foreground-muted uppercase tracking-wide">Quantity</p>
                            <p className="text-base font-bold text-foreground">{req.quantity || "N/A"}</p>
                          </div>
                          <div className="bg-foreground/5 rounded-lg p-2 text-center">
                            <p className="text-[10px] font-medium text-foreground-muted uppercase tracking-wide">Total</p>
                            <p className="text-base font-bold text-primary">{formatCurrency(req.totalAmount)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-3 bg-foreground/5 border-t border-border/50 flex justify-between items-center">
                        <div>
                          <p className="text-xs font-medium text-foreground">{req.supplierId?.name || "Global Partner"}</p>
                          <p className="text-[10px] text-foreground-muted flex items-center gap-1 mt-0.5">
                            <CalendarDaysIcon className="w-3 h-3" />
                            {new Date(req.createdAt).toLocaleDateString()}
                          </p>
                        </div>

                        {req.status === "Approved" && req.paymentStatus !== "Paid" && (
                          <button
                            onClick={() => handleOpenPaymentModal(req)}
                            className="btn btn-primary py-1.5 px-4 text-[10px] font-semibold uppercase tracking-wide"
                          >
                            Pay Now
                          </button>
                        )}
                        {req.paymentStatus === "Paid" && (
                          <div className="flex items-center gap-1.5 text-emerald-500">
                            <CheckCircleIcon className="w-4 h-4" />
                            <span className="text-[10px] font-semibold uppercase">Paid</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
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
          <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card rounded-2xl max-w-md w-full p-6 shadow-2xl border border-border/50 animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-start mb-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <UserIcon className="w-8 h-8 text-primary" />
                </div>
                <button onClick={() => setSelectedSupplier(null)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <XMarkIcon className="w-5 h-5 text-foreground-muted" />
                </button>
              </div>
              <h2 className="text-xl font-bold text-foreground mb-1">{selectedSupplier.name}</h2>
              <div className="space-y-3 mt-4">
                <div className="flex items-center gap-3 text-sm text-foreground-muted">
                  <EnvelopeIcon className="w-4 h-4 text-primary/60" />
                  {selectedSupplier.email}
                </div>
                <div className="flex items-center gap-3 text-sm text-foreground-muted">
                  <PhoneIcon className="w-4 h-4 text-primary/60" />
                  {selectedSupplier.phone || "Contact information pending"}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-6">
                <a href={`tel:${selectedSupplier.phone}`} className="btn btn-primary py-2.5 text-sm font-medium flex items-center justify-center gap-2">
                  <PhoneIcon className="w-4 h-4" /> Call
                </a>
                <a href={`mailto:${selectedSupplier.email}`} className="btn btn-secondary py-2.5 text-sm font-medium flex items-center justify-center gap-2">
                  <EnvelopeIcon className="w-4 h-4" /> Email
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Purchase Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card rounded-2xl max-w-md w-full shadow-2xl border border-border/50 animate-in zoom-in-95 duration-200 overflow-hidden">
              <div className="flex justify-between items-center p-5 border-b border-border/50">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <ClipboardDocumentCheckIcon className="w-5 h-5 text-primary" />
                  {isConfirming ? "Confirm Order" : "New Purchase Request"}
                </h2>
                <button onClick={() => setShowRequestModal(false)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <XMarkIcon className="w-5 h-5 text-foreground-muted" />
                </button>
              </div>

              {!isConfirming ? (
                <form onSubmit={(e) => { e.preventDefault(); setIsConfirming(true); }} className="p-5 space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Project</label>
                    <select required value={requestForm.projectId} onChange={e => setRequestForm({ ...requestForm, projectId: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                      <option value="">Select a project</option>
                      {projects.map(p => <option key={p._id} value={p._id}>{p.title || p.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Quantity</label>
                      <input required type="number" min="1" value={requestForm.quantity} onChange={e => handleQuantityChange(e.target.value)} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="Quantity" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Total Amount</label>
                      <div className="w-full px-4 py-2.5 bg-primary/5 border border-primary/20 rounded-lg text-primary font-semibold">
                        {formatCurrency(requestForm.totalAmount)}
                      </div>
                    </div>
                  </div>
                  <div className="bg-foreground/5 rounded-lg p-4">
                    <p className="text-xs font-medium text-foreground-muted mb-1">Material</p>
                    <p className="text-sm font-bold text-foreground">{requestForm.materialName}</p>
                    <p className="text-xs text-foreground-muted mt-1">Unit Price: {formatCurrency(requestForm.unitPrice)}</p>
                  </div>
                  <button type="submit" className="btn btn-primary w-full py-3 font-semibold flex items-center justify-center gap-2">
                    Continue <PaperAirplaneIcon className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="p-5 space-y-5">
                  <div className="bg-foreground/5 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground-muted">Material</span>
                      <span className="font-medium text-foreground">{requestForm.materialName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground-muted">Quantity</span>
                      <span className="font-medium text-foreground">{requestForm.quantity}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground-muted">Unit Price</span>
                      <span className="font-medium">{formatCurrency(requestForm.unitPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t border-border/50">
                      <span className="text-primary font-medium">Total Payable</span>
                      <span className="text-primary font-bold text-lg">{formatCurrency(requestForm.totalAmount)}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                    <ShieldCheckIcon className="w-5 h-5 text-amber-500 shrink-0" />
                    <p className="text-xs text-amber-200/90">By confirming, you are sending a binding procurement request to the supplier.</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setIsConfirming(false)} className="btn btn-secondary flex-1 py-2.5 text-sm font-medium">
                      Edit
                    </button>
                    <button
                      onClick={handleCreateRequest}
                      disabled={requestLoading}
                      className="btn btn-primary flex-[2] py-2.5 text-sm font-medium flex items-center justify-center gap-2"
                    >
                      {requestLoading ? "Sending..." : "Confirm & Send"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Add/Edit Listing Modal */}
        {showFormModal && (
          <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card rounded-2xl w-full max-w-lg shadow-2xl border border-border/50 animate-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center p-5 border-b border-border/50">
                <div>
                  <h2 className="text-lg font-bold">{editingResource ? "Update Listing" : "New Listing"}</h2>
                  <p className="text-xs text-foreground-muted mt-0.5">Add your offer to the marketplace</p>
                </div>
                <button onClick={() => setShowFormModal(false)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <XMarkIcon className="w-5 h-5 text-foreground-muted" />
                </button>
              </div>
              <form onSubmit={handleSubmitListing} className="p-5 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Company</label>
                    <select required value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                      <option value="">Select company</option>
                      {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Material</label>
                    <select required value={form.materialId} onChange={e => setForm({ ...form, materialId: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                      <option value="">Select material</option>
                      {materials.map(m => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Price (NPR)</label>
                    <input required type="number" step="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="Price per unit" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Location</label>
                    <input required type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="City, Country" />
                  </div>
                </div>
                <div className="flex gap-3 pt-3">
                  <button type="button" onClick={() => setShowFormModal(false)} className="btn btn-secondary flex-1 py-2.5 text-sm font-medium">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary flex-1 py-2.5 text-sm font-medium">
                    {editingResource ? "Update Listing" : "Publish Listing"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// --- Sub-components ---

const RequestTable = ({ requests, formatCurrency, onPay }) => {
  const getStatusStyles = (status) => {
    switch (status) {
      case "Approved": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "Rejected": return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      default: return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    }
  };

  const getPaymentStyles = (status) => {
    switch (status) {
      case "Paid": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "Pending Verification": return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      default: return "bg-foreground/5 text-foreground-muted border-border/50";
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border/50 bg-foreground/5">
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Material</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Project</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Supplier</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Qty</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Total</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Status</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted">Payment</th>
            <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wide text-foreground-muted text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/30">
          {requests.map((req) => (
            <tr key={req._id} className="hover:bg-foreground/5 transition-colors">
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <TruckIcon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{req.material || "Bulk Order"}</p>
                    <p className="text-[10px] text-foreground-muted">{new Date(req.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </td>
              <td className="px-5 py-4">
                <span className="text-sm text-foreground-muted">{req.projectId?.title || "Internal"}</span>
              </td>
              <td className="px-5 py-4">
                <span className="text-sm text-foreground-muted">{req.supplierId?.name || "Global Partner"}</span>
              </td>
              <td className="px-5 py-4">
                <span className="text-sm font-semibold text-foreground">{req.quantity || "N/A"}</span>
              </td>
              <td className="px-5 py-4">
                <span className="text-sm font-semibold text-primary">{formatCurrency(req.totalAmount)}</span>
              </td>
              <td className="px-5 py-4">
                <span className={`px-2 py-1 rounded-full text-[9px] font-semibold uppercase border ${getStatusStyles(req.status)}`}>
                  {req.status || 'Pending'}
                </span>
              </td>
              <td className="px-5 py-4">
                <span className={`px-2 py-1 rounded-full text-[9px] font-semibold uppercase border ${getPaymentStyles(req.paymentStatus)}`}>
                  {req.paymentStatus || 'Unpaid'}
                </span>
              </td>
              <td className="px-5 py-4 text-right">
                {req.status === "Approved" && req.paymentStatus !== "Paid" && (
                  <button
                    onClick={() => onPay(req)}
                    className="btn btn-primary py-1.5 px-4 text-[10px] font-semibold uppercase tracking-wide"
                  >
                    Pay Now
                  </button>
                )}
                {req.paymentStatus === "Paid" && (
                  <div className="flex items-center justify-end gap-1.5 text-emerald-500">
                    <CheckCircleIcon className="w-4 h-4" />
                    <span className="text-[10px] font-semibold uppercase">Paid</span>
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
    <div className="bg-card/50 backdrop-blur-sm rounded-xl border border-border/50 overflow-hidden hover:border-primary/30 hover:shadow-xl transition-all duration-300">
      <div className="p-6 border-b border-border/50 bg-gradient-to-r from-foreground/5 to-transparent">
        <div className="flex justify-between items-start mb-6">
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
            <CubeIcon className="w-7 h-7 text-primary" />
          </div>
          <div className="text-right">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-primary/70">From</span>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(cheapest.price)}</p>
          </div>
        </div>
        <div>
          <h3 className="text-xl font-bold text-foreground mb-2">{material?.name || "Unknown Product"}</h3>
          <div className="flex flex-wrap gap-2">
            <span className="px-2 py-0.5 bg-foreground/5 rounded-full text-[9px] font-medium text-foreground-muted uppercase border border-border/50">
              {material?.unit || "Unit"}
            </span>
            <span className="px-2 py-0.5 bg-primary/10 rounded-full text-[9px] font-medium text-primary uppercase">
              {suppliers.length} Offers
            </span>
          </div>
        </div>
      </div>

      <div className="divide-y divide-border/30">
        <div className="px-6 py-3 bg-foreground/5 flex justify-between text-[9px] font-semibold uppercase tracking-wide text-foreground-muted">
          <span>Supplier</span>
          <span>Rate</span>
        </div>
        {suppliers.sort((a, b) => a.price - b.price).map(s => {
          const isCheapest = s._id === cheapest._id;
          const isOwn = s.supplierId?._id === userSession?._id;

          return (
            <div key={s._id} className={`px-6 py-4 flex items-center justify-between hover:bg-foreground/5 transition-colors ${isOwn ? 'bg-primary/5 border-l-2 border-primary' : ''}`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isCheapest ? 'bg-emerald-500/10 text-emerald-500' : 'bg-foreground/5 text-foreground-muted'}`}>
                  <BuildingOfficeIcon className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onViewSupplier(s.supplierId)}
                      className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
                    >
                      {s.supplierId?.name || "Global Partner"}
                    </button>
                    {isCheapest && (
                      <span className="text-[8px] font-bold bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded-full">
                        Best
                      </span>
                    )}
                    {isOwn && (
                      <span className="text-[8px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                        You
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-foreground-muted flex items-center gap-1 mt-0.5">
                    <MapPinIcon className="w-2.5 h-2.5" />
                    {s.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className={`text-base font-bold ${isCheapest ? 'text-emerald-500' : 'text-foreground'}`}>
                    {formatCurrency(s.price)}
                  </p>
                  <p className="text-[8px] text-foreground-muted">per unit</p>
                </div>
                {isOwn ? (
                  <div className="flex gap-1">
                    <button onClick={() => onEdit(s)} className="p-1.5 rounded-lg hover:bg-primary/10 text-primary transition-colors">
                      <PencilIcon className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => onDelete(s._id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors">
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onRequest(s)}
                    className="btn btn-secondary py-1.5 px-3 text-[9px] font-semibold uppercase tracking-wide"
                  >
                    Request
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GlobalResources;