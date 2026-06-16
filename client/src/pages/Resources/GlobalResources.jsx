import React, { useEffect, useState, useCallback, useContext, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getGlobalResources,
  createPrice,
  updatePrice,
  deletePrice,
  getGlobalMaterials,
} from "../../services/resourceService.js";

import {
  getProjects,
  getPurchaseRequests,
  updatePurchaseRequest,
  createPurchaseRequest,
  acceptPurchaseRequest,
  rejectPurchaseRequest,
  processCashPayment,
  verifyCashPayment,
  createPaymentRequest,
  approvePaymentRequest,
  rejectPaymentRequest
} from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import RatesDashboard from "../Rates/RatesDashboard.jsx";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Table from "../../components/ui/Table.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import {
  Mail,
  Phone,
  User,
  Building2,
  MapPin,
  Coins,
  Pencil,
  Trash2,
  Plus,
  Search,
  X,
  Globe,
  Box,
  Filter,
  Truck,
  ClipboardCheck,
  List,
  LayoutGrid,
  Banknote,
  ShieldCheck,
  FileText,
  Send,
  Inbox,
  CheckCircle,
  XCircle,
  Lock,
  ExternalLink,
  Download
} from "lucide-react";

const GlobalResources = () => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");
  const location = useLocation();
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [activeTab, setActiveTab] = useState("marketplace");
  const [viewMode, setViewMode] = useState("table");
  const [resources, setResources] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [form, setForm] = useState({ materialId: "", price: "", location: "", availability: true });

  const [editingResource, setEditingResource] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [activeStats, setActiveStats] = useState({ totalMaterials: 0, totalListings: 0, uniqueSuppliers: 0, avgPrice: 0 });

  const companies = useMemo(() => {
    const map = new Map();
    resources.forEach((resource) => {
      const company = resource.companyId;
      if (company && company._id) {
        if (!map.has(company._id)) {
          map.set(company._id, { _id: company._id, name: company.name || resource.supplierId?.name || "Supplier" });
        }
      }
    });
    return Array.from(map.values());
  }, [resources]);

  // Payment Requests State and handlers
  const [viewingPR, setViewingPR] = useState(null);
  const [payingRequest, setPayingRequest] = useState(null);

  const handleCreatePaymentRequest = async (requestId) => {
    try {
      await createPaymentRequest(token, requestId);
      setSuccessMessage("Payment Request created and sent for approval.");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchRequests();
    } catch (e) {
      setError(e.message || "Failed to create payment request");
    }
  };

  const handleApprovePaymentRequest = async (requestId) => {
    try {
      await approvePaymentRequest(token, requestId);
      setSuccessMessage("Payment Request approved successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchRequests();
    } catch (e) {
      setError(e.message || "Failed to approve payment request");
    }
  };

  const handleRejectPaymentRequest = async (requestId, reason) => {
    try {
      await rejectPaymentRequest(token, requestId, reason);
      setSuccessMessage("Payment Request declined.");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchRequests();
    } catch (e) {
      setError(e.message || "Failed to decline payment request");
    }
  };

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

  const [orderTab, setOrderTab] = useState(user?.role === 'supplier' ? 'incoming' : 'outgoing');
  const [requests, setRequests] = useState([]);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await getPurchaseRequests(token);
      const rArr = res.data || (Array.isArray(res) ? res : (res.purchaseRequests || []));
      setRequests(rArr);
    } catch (err) { console.error("Failed to load requests", err); }
  }, [token]);

  const displayRequests = useMemo(() => {
    return requests.filter(r => {
      if (user?.role === 'admin') return true;

      const sId = r.supplierId?._id || r.supplierId;
      const rId = r.requesterId?._id || r.requesterId;

      if (orderTab === 'incoming') {
        return String(sId) === String(user?._id);
      }

      // Outgoing case:
      if (String(rId) === String(user?._id)) return true;
      if (user?.role === 'contractor' || user?.role === 'engineer' || user?.role === 'client') return true;

      return false;
    });
  }, [requests, orderTab, user?._id, user?.role]);

  const isSupplierView = orderTab === 'incoming';
  const orderSummary = useMemo(() => {
    const total = displayRequests.length;
    const awaitingApproval = displayRequests.filter(req => isPendingStatus(req.status)).length;
    const paymentPending = displayRequests.filter(req => isPaymentPendingStatus(req.status)).length;
    const readyToPay = displayRequests.filter(req => !isSupplierView && String(req.requesterId?._id || req.requesterId) === String(user?._id) && canPayNow(req.status, req.paymentStatus)).length;
    return { total, awaitingApproval, paymentPending, readyToPay };
  }, [displayRequests, isSupplierView, user?._id]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resourcesRes, globalMatsRes, projectsRes] = await Promise.all([
        getGlobalResources(token),
        getGlobalMaterials(token),
        getProjects(token)
      ]);

      const resourcesList = resourcesRes.data?.resources
        ? resourcesRes.data.resources
        : (Array.isArray(resourcesRes.data) ? resourcesRes.data : (Array.isArray(resourcesRes.resources) ? resourcesRes.resources : []));
      setResources(resourcesList);

      // Use global materials (admin-created) for the supplier listing form
      const gmList = globalMatsRes.data?.materials || globalMatsRes.data || [];
      setMaterials(Array.isArray(gmList) ? gmList : []);

      const pList = projectsRes.data || projectsRes.projects || projectsRes || [];
      setProjects(Array.isArray(pList) ? pList : []);

      await fetchRequests();
    } catch (err) {
      console.error("Failed to load marketplace:", err);
      setError("Failed to load resource marketplace.");
    }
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
    if (tabParam === "requests" || tabParam === "rates" || tabParam === "marketplace") {
      setActiveTab(tabParam);
    }
  }, [location.search]);

  const handleSubmitListing = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        materialId: form.materialId,
        price: parseFloat(form.price),
        location: form.location.trim(),
        availability: form.availability !== false,
      };
      if (editingResource) {
        await updatePrice(editingResource._id, payload, token);
        setSuccessMessage("Listing updated successfully.");
      } else {
        await createPrice(payload, token);
        setSuccessMessage("Your price listing is now live on the marketplace!");
      }
      setShowFormModal(false);
      setForm({ materialId: "", price: "", location: "", availability: true });
      setEditingResource(null);
      fetchData();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Failed to save listing.";
      setError(msg);
    }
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

  const handleUpdateStatus = async (id, update) => {
    try {
      if (update === "Approved") {
        await acceptPurchaseRequest(token, id);
      } else if (update === "Rejected") {
        await rejectPurchaseRequest(token, id);
      } else {
        const payload = typeof update === 'string' ? { status: update } : update;
        await updatePurchaseRequest(token, id, payload);
      }
      setSuccessMessage(`Order updated successfully!`);
      fetchRequests();
      window.dispatchEvent(new Event('notificationUpdated'));
    } catch (err) {
      setError("Action failed. Please verify connection.");
    }
  };

  const handlePayment = (req) => {
    navigate(`/dashboard/checkout/${req._id}`, { state: { request: req } });
  };

  const handleCashPayment = async (req) => {
    if (!window.confirm("Are you sure you want to log a cash payment? This will prompt the supplier to verify receipt upon delivery.")) return;
    try {
      await processCashPayment(token, req._id);
      setSuccessMessage("Cash payment logged. Supplier must verify cash receipt.");
      fetchRequests();
    } catch (err) {
      setError(err.message || "Failed to log cash payment.");
    }
  };

  const handleVerifyCashPayment = async (reqId) => {
    if (!window.confirm("Are you sure you want to verify receipt of this cash payment? This will mark the transaction as fully paid.")) return;
    try {
      await verifyCashPayment(token, reqId);
      setSuccessMessage("Cash payment verified successfully!");
      fetchRequests();
    } catch (err) {
      setError(err.message || "Failed to verify cash payment.");
    }
  };

  const handleDownloadReceipt = (req) => {
    generateReceipt(req);
  };

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized access</p>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-background/95 animate-fadeIn">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10">
        <header className="mb-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
            <PageHeader
              eyebrow="Resources"
              title={activeTab === 'marketplace' ? 'Material Marketplace' : 'Purchase Requests'}
              description={activeTab === 'marketplace'
                ? 'Discover and compare verified supplier offers for your procurement needs.'
                : 'Track order progress, manage payments, and review procurement history.'}
              className="w-full"
              actions={activeTab === 'marketplace' ? (
                <span className="text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20 px-3 py-1 rounded-full tracking-wide ml-2">
                  {sortedGroupedArray.length} products
                </span>
              ) : null}
            />

            <div className="flex flex-wrap items-center gap-3">
              <div className="tab-bar border border-border/50 bg-card/50 backdrop-blur-sm">
                <button
                  onClick={() => setActiveTab("marketplace")}
                  className={`tab-item ${activeTab === 'marketplace' ? 'active' : ''}`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  Browse
                </button>
                <button
                  onClick={() => setActiveTab("requests")}
                  className={`tab-item ${activeTab === 'requests' ? 'active' : ''}`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  My Orders
                  {displayRequests.length > 0 && (
                    <span className="badge bg-primary text-foreground ml-1.5 px-1.5 py-0.5 text-[9px] rounded-full">
                      {displayRequests.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("rates")}
                  className={`tab-item ${activeTab === 'rates' ? 'active' : ''}`}
                >
                  <List className="w-4 h-4 shrink-0" />
                  Rates Framework
                </button>
              </div>

            </div>
          </div>

          {activeTab === 'marketplace' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              <div className="bg-gradient-to-br from-card/80 to-card/40 rounded-3xl border border-border p-6 shadow-xl backdrop-blur-md group hover:border-primary/30 transition-all duration-500 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-foreground-muted text-[10px] font-black uppercase tracking-[0.2em] opacity-70">Catalog</p>
                    <p className="text-3xl font-black text-foreground tracking-tighter">{activeStats.totalMaterials}</p>
                    <p className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">Categories</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 group-hover:scale-110 transition-transform duration-500">
                    <Box className="w-7 h-7" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card/80 to-card/40 rounded-3xl border border-border p-6 shadow-xl backdrop-blur-md group hover:border-emerald-500/30 transition-all duration-500 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-foreground-muted text-[10px] font-black uppercase tracking-[0.2em] opacity-70">Listings</p>
                    <p className="text-3xl font-black text-foreground tracking-tighter">{activeStats.totalListings}</p>
                    <p className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">Live Offers</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20 group-hover:scale-110 transition-transform duration-500">
                    <FileText className="w-7 h-7" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card/80 to-card/40 rounded-3xl border border-border p-6 shadow-xl backdrop-blur-md group hover:border-blue-500/30 transition-all duration-500 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-foreground-muted text-[10px] font-black uppercase tracking-[0.2em] opacity-70">Suppliers</p>
                    <p className="text-3xl font-black text-foreground tracking-tighter">{activeStats.uniqueSuppliers}</p>
                    <p className="text-[10px] text-blue-500 font-bold flex items-center gap-1">Verified Partners</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20 group-hover:scale-110 transition-transform duration-500">
                    <Building2 className="w-7 h-7" />
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-card/80 to-card/40 rounded-3xl border border-border p-6 shadow-xl backdrop-blur-md group hover:border-amber-500/30 transition-all duration-500 hover:-translate-y-1">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-foreground-muted text-[10px] font-black uppercase tracking-[0.2em] opacity-70">Avg. Rate</p>
                    <p className="text-2xl font-black text-primary tracking-tight">{formatCurrency(activeStats.avgPrice)}</p>
                    <p className="text-[10px] text-amber-500 font-bold flex items-center gap-1">Global Benchmark</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20 group-hover:scale-110 transition-transform duration-500">
                    <Banknote className="w-7 h-7" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'marketplace' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="search-wrapper flex-1">
                  <Search className={`search-icon ${searchQuery ? 'hidden' : ''} w-4 h-4`} />
                  <Input
                    type="text"
                    placeholder="Search materials, suppliers, or locations"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`${!searchQuery ? 'pl-11' : 'pl-4'} pr-10 py-3 text-sm font-semibold`}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-foreground/5 transition-colors"
                    >
                      <X className="w-4 h-4 text-foreground-muted" />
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
                    <Filter className="w-4 h-4" />
                    Filters
                    {(filterCompany || filterMaterial || filterLocation || maxPrice) && (
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                  </button>

                  {user?.role === "supplier" && (
                    <Button
                      onClick={() => { setEditingResource(null); setForm({ materialId: "", price: "", location: "", availability: true }); setShowFormModal(true); }}
                      className="px-5 py-3 text-sm font-semibold shadow-lg shadow-primary/20 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      Add Listing
                    </Button>
                  )}
                </div>
              </div>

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

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}
        {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}
        {loading && <Loading message="Loading marketplace..." />}

        {activeTab === 'rates' ? (
          <div className="animate-in fade-in duration-300">
            <RatesDashboard />
          </div>
        ) : activeTab === 'marketplace' ? (
          <div className="animate-in fade-in duration-300">
            {sortedGroupedArray.length === 0 ? (
              <div className="py-20 text-center">
                <div className="w-20 h-20 mx-auto bg-card/50 rounded-2xl flex items-center justify-center border border-border/50 mb-4">
                  <Box className="w-10 h-10 text-foreground-muted" />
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {sortedGroupedArray.map((group, idx) => (
                  <div
                    key={group.material?._id}
                    className="animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both"
                    style={{ animationDelay: `${idx * 75}ms` }}
                  >
                    <MaterialComparisonCard
                      material={group.material}
                      suppliers={group.suppliers}
                      userSession={user}
                      onViewSupplier={setSelectedSupplier}
                      onEdit={(r) => { setEditingResource(r); setForm({ materialId: r.materialId?._id || "", price: r.price || "", location: r.location || "", availability: r.availability !== false }); setShowFormModal(true); }}
                      onDelete={(id) => { if (window.confirm("Delete this listing?")) deletePrice(id, token).then(() => fetchData()); }}
                      formatCurrency={formatCurrency}
                      onRequest={(s) => openRequestModal(s.supplierId?._id, group.material?.name, s.price, group.material?._id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="animate-in fade-in duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 bg-card/30 p-6 rounded-2xl border border-border/50">
              <div>
                <h2 className="text-2xl font-black tracking-tight">{orderTab === 'incoming' ? 'Material Supply Queue' : 'Procurement History'}</h2>
                <p className="text-xs text-foreground-muted mt-1 uppercase tracking-widest font-bold">
                  {orderTab === 'incoming' ? 'Fulfill and manage your incoming material sales' : 'Track and manage your material procurement requests'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="tab-bar bg-background/50 border border-border/30">
                  <button onClick={() => setOrderTab('incoming')} className={`tab-item ${orderTab === 'incoming' ? 'active' : ''}`}>Incoming</button>
                  <button onClick={() => setOrderTab('outgoing')} className={`tab-item ${orderTab === 'outgoing' ? 'active' : ''}`}>Outgoing</button>
                </div>
                <div className="view-toggle border border-border/30 bg-background/50 rounded-xl p-1">
                  <button onClick={() => setViewMode('card')} className={`p-2 rounded-lg transition-all ${viewMode === 'card' ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground'}`}><LayoutGrid size={16} /></button>
                  <button onClick={() => setViewMode('table')} className={`p-2 rounded-lg transition-all ${viewMode === 'table' ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground'}`}><List size={16} /></button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
              <div className="bg-card/30 border border-border/50 rounded-3xl p-5">
                <p className="text-[10px] uppercase tracking-[0.32em] text-foreground-muted font-black mb-3">Orders</p>
                <p className="text-3xl font-black text-foreground">{orderSummary.total}</p>
                <p className="text-xs text-foreground-muted mt-1">Visible in this view</p>
              </div>
              <div className="bg-card/30 border border-border/50 rounded-3xl p-5">
                <p className="text-[10px] uppercase tracking-[0.32em] text-foreground-muted font-black mb-3">Waiting Approval</p>
                <p className="text-3xl font-black text-amber-500">{orderSummary.awaitingApproval}</p>
                <p className="text-xs text-foreground-muted mt-1">Supplier decisions pending</p>
              </div>
              <div className="bg-card/30 border border-border/50 rounded-3xl p-5">
                <p className="text-[10px] uppercase tracking-[0.32em] text-foreground-muted font-black mb-3">Payment Requests</p>
                <p className="text-3xl font-black text-indigo-500">{orderSummary.paymentPending}</p>
                <p className="text-xs text-foreground-muted mt-1">Awaiting supplier approval</p>
              </div>
              <div className="bg-card/30 border border-border/50 rounded-3xl p-5">
                <p className="text-[10px] uppercase tracking-[0.32em] text-foreground-muted font-black mb-3">Ready to Pay</p>
                <p className="text-3xl font-black text-emerald-500">{orderSummary.readyToPay}</p>
                <p className="text-xs text-foreground-muted mt-1">Actionable payments</p>
              </div>
            </div>

            {displayRequests.length === 0 ? (
              <div className="py-24 text-center bg-card/20 rounded-3xl border-2 border-dashed border-border/50">
                <div className="w-20 h-20 mx-auto bg-foreground/5 rounded-2xl flex items-center justify-center mb-6">
                  {orderTab === 'incoming' ? <Inbox className="w-10 h-10 text-foreground-muted/40" /> : <Send className="w-10 h-10 text-foreground-muted/40" />}
                </div>
                <h3 className="text-xl font-bold text-foreground">No records found</h3>
                <p className="text-sm text-foreground-muted mt-2 max-w-xs mx-auto italic">Your material pipeline is currently empty in this category.</p>
                {orderTab === 'outgoing' && (
                  <button onClick={() => setActiveTab('marketplace')} className="btn btn-primary text-xs mt-6 px-8 flex items-center gap-2 mx-auto">
                    <Globe size={14} /> Explore Marketplace
                  </button>
                )}
              </div>
            ) : viewMode === 'card' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayRequests.map((req) => (
                  <RequestCard
                    key={req._id}
                    req={req}
                    isSupplierView={orderTab === 'incoming'}
                    onStatusUpdate={handleUpdateStatus}
                    onPayment={handlePayment}
                    onDownload={handleDownloadReceipt}
                    formatCurrency={formatCurrency}
                    handleCreatePaymentRequest={handleCreatePaymentRequest}
                    setViewingPR={setViewingPR}
                    setPayingRequest={setPayingRequest}
                    user={user}
                    onVerifyCash={handleVerifyCashPayment}
                  />
                ))}
              </div>
            ) : (
              <RequestTable
                requests={displayRequests}
                isSupplierView={orderTab === 'incoming'}
                onStatusUpdate={handleUpdateStatus}
                onPayment={handlePayment}
                onDownload={handleDownloadReceipt}
                formatCurrency={formatCurrency}
                handleCreatePaymentRequest={handleCreatePaymentRequest}
                setViewingPR={setViewingPR}
                setPayingRequest={setPayingRequest}
                user={user}
                onVerifyCash={handleVerifyCashPayment}
              />
            )}
          </div>
        )}

        {/* Supplier Info Modal */}
        {selectedSupplier && (
          <Modal open={!!selectedSupplier} onClose={() => setSelectedSupplier(null)} title="Supplier Details">
            <div className="max-w-md w-full">
              <div className="flex justify-between items-start mb-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-primary" />
                </div>
                <button onClick={() => setSelectedSupplier(null)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <X className="w-5 h-5 text-foreground-muted" />
                </button>
              </div>
              <h2 className="text-xl font-bold text-foreground mb-1">{selectedSupplier.name}</h2>
              <div className="space-y-3 mt-4">
                <div className="flex items-center gap-3 text-sm text-foreground-muted">
                  <Mail className="w-4 h-4 text-primary/60" />
                  {selectedSupplier.email}
                </div>
                <div className="flex items-center gap-3 text-sm text-foreground-muted">
                  <Phone className="w-4 h-4 text-primary/60" />
                  {selectedSupplier.phone || "Contact information pending"}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-6">
                <a href={`tel:${selectedSupplier.phone}`} className="btn btn-primary py-2.5 text-sm font-medium flex items-center justify-center gap-2">
                  <Phone className="w-4 h-4" /> Call
                </a>
                <a href={`mailto:${selectedSupplier.email}`} className="btn btn-secondary py-2.5 text-sm font-medium flex items-center justify-center gap-2">
                  <Mail className="w-4 h-4" /> Email
                </a>
              </div>
            </div>
          </Modal>
        )}

        {/* Purchase Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-card rounded-2xl max-w-md w-full shadow-2xl border border-border/50 animate-in zoom-in-95 duration-200 overflow-hidden">
              <div className="flex justify-between items-center p-5 border-b border-border/50">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-primary" />
                  {isConfirming ? "Confirm Order" : "New Purchase Request"}
                </h2>
                <button onClick={() => setShowRequestModal(false)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <X className="w-5 h-5 text-foreground-muted" />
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
                    Continue <Send className="w-4 h-4" />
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
                    <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0" />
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
                  <h2 className="text-lg font-bold">{editingResource ? "Update Listing" : "Add Price to Marketplace"}</h2>
                  <p className="text-xs text-foreground-muted mt-0.5">{editingResource ? "Update your offer" : "Pick from the global catalog and set your price"}</p>
                </div>
                <button onClick={() => setShowFormModal(false)} className="p-1 rounded-lg hover:bg-foreground/5 transition-colors">
                  <X className="w-5 h-5 text-foreground-muted" />
                </button>
              </div>
              <form onSubmit={handleSubmitListing} className="p-5 space-y-5">
                {/* Global Catalog Material Picker */}
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Material *</label>
                  {materials.length === 0 ? (
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs leading-relaxed">
                      No global materials yet. The admin must add materials to the catalog before suppliers can list prices.
                    </div>
                  ) : (
                    <select required value={form.materialId} onChange={e => setForm({ ...form, materialId: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm">
                      <option value="">Select a material from catalog</option>
                      {materials.map(m => <option key={m._id} value={m._id}>{m.name}{m.code ? ` (${m.code})` : ""} — {m.category} / {m.unit}</option>)}
                    </select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Price (NPR) *</label>
                    <input required type="number" min="1" step="1" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="Price per unit" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-1.5">Location *</label>
                    <input required type="text" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="w-full px-4 py-2.5 bg-foreground/5 border border-border/50 rounded-lg focus:border-primary outline-none text-sm" placeholder="e.g. Kathmandu" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-2">Availability</label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setForm({ ...form, availability: true })} className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${form.availability === true ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" : "bg-foreground/5 text-foreground-muted border-border"}`}>In Stock</button>
                    <button type="button" onClick={() => setForm({ ...form, availability: false })} className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-all ${form.availability === false ? "bg-rose-500/20 text-rose-400 border-rose-500/40" : "bg-foreground/5 text-foreground-muted border-border"}`}>Out of Stock</button>
                  </div>
                </div>
                <div className="flex gap-3 pt-3">
                  <button type="button" onClick={() => setShowFormModal(false)} className="btn btn-secondary flex-1 py-2.5 text-sm font-medium">Cancel</button>
                  <button type="submit" disabled={materials.length === 0} className="btn btn-primary flex-1 py-2.5 text-sm font-medium disabled:opacity-40">{editingResource ? "Update Listing" : "Publish Listing"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* VIEW PAYMENT REQUEST MODAL */}
        <Modal
          title="Payment Request Details"
          open={!!viewingPR}
          onClose={() => setViewingPR(null)}
          footer={(
            <div className="flex gap-3 justify-end w-full">
              <Button variant="secondary" onClick={() => setViewingPR(null)}>Close</Button>
              {((user?.role === "supplier" || user?.role === "admin") && viewingPR?.status === "PAYMENT_PENDING") && (
                <>
                  <Button
                    variant="danger"
                    onClick={() => {
                      handleRejectPaymentRequest(viewingPR._id, "Declined by Supplier");
                      setViewingPR(null);
                    }}
                  >
                    Reject Payment
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => {
                      handleApprovePaymentRequest(viewingPR._id);
                      setViewingPR(null);
                    }}
                  >
                    Approve Payment
                  </Button>
                </>
              )}
            </div>
          )}
        >
          {viewingPR && (() => {
            const req = viewingPR;
            return (
              <div className="space-y-4 max-w-md w-full">
                <div className="flex justify-between items-center pb-2 border-b border-border/40">
                  <span className="text-xs text-foreground-muted font-bold uppercase tracking-widest">Document Status</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border ${req.status === "PAYMENT_APPROVED"
                      ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                      : req.status === "PAYMENT_PENDING"
                        ? "text-amber-500 bg-amber-500/10 border-amber-500/20 animate-pulse"
                        : "text-rose-500 bg-rose-500/10 border-rose-500/20"
                    }`}>
                    {req.status}
                  </span>
                </div>
                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground-muted">Material Item</span>
                    <span className="font-semibold text-foreground">{req.material}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground-muted">Quantity</span>
                    <span className="font-semibold text-foreground">{req.quantity || "1 Unit"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground-muted">Total Payable</span>
                    <span className="font-bold text-primary font-mono">{formatCurrency(req.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-border/40">
                    <span className="text-foreground-muted">Supplier Node</span>
                    <span className="font-semibold text-foreground italic">{req.supplierId?.name || "Vendor"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground-muted">Requester Contractor</span>
                    <span className="font-semibold text-foreground italic">{req.requesterId?.name || "Member"}</span>
                  </div>
                </div>
                {req.status === "PAYMENT_PENDING" && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg mt-4">
                    <p className="text-xs text-amber-200/90 leading-relaxed font-medium">
                      {user?.role === "supplier" || user?.role === "admin"
                        ? "As a supplier/admin, you can approve or reject this payment request. Once approved, the contractor can complete the checkout."
                        : "Awaiting supplier approval. Once approved, the 'Pay Now' button will become active."}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}
        </Modal>

        {/* PAY NOW SELECT METHOD MODAL */}
        <Modal
          title="Select Payment Method"
          open={!!payingRequest}
          onClose={() => setPayingRequest(null)}
          footer={(
            <div className="flex justify-end w-full">
              <Button variant="secondary" onClick={() => setPayingRequest(null)}>Cancel</Button>
            </div>
          )}
        >
          {payingRequest && (
            <div className="space-y-5 max-w-md w-full">
              <p className="text-xs text-foreground-muted uppercase tracking-widest font-black leading-snug">Choose Settlement Option</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    const req = payingRequest;
                    setPayingRequest(null);
                    handleCashPayment(req);
                  }}
                  className="flex flex-col items-center justify-center p-5 rounded-2xl border border-border/60 bg-foreground/[0.02] hover:bg-primary/5 hover:border-primary/40 transition-all duration-300 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Banknote size={22} />
                  </div>
                  <span className="text-sm font-bold text-foreground">Cash Payment</span>
                  <span className="text-[10px] text-foreground-muted mt-1 text-center font-medium leading-normal">Log physical cash transaction upon delivery clearance.</span>
                </button>

                <button
                  onClick={() => {
                    const req = payingRequest;
                    setPayingRequest(null);
                    handlePayment(req);
                  }}
                  className="flex flex-col items-center justify-center p-5 rounded-2xl border border-border/60 bg-foreground/[0.02] hover:bg-primary/5 hover:border-primary/40 transition-all duration-300 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <ExternalLink size={20} />
                  </div>
                  <span className="text-sm font-bold text-foreground">Khalti Gateway</span>
                  <span className="text-[10px] text-foreground-muted mt-1 text-center font-medium leading-normal">Settle invoice instantly online via Khalti payment portal.</span>
                </button>
              </div>
            </div>
          )}
        </Modal>
      </main>
    </div>
  );
};

// --- Sub-components ---

const normalizeStatus = (status) => (typeof status === "string" ? status.trim().toUpperCase() : "");
const normalizePaymentStatus = (status) => (typeof status === "string" ? status.trim().toUpperCase() : "");
const isPendingStatus = (status) => ["PENDING", "REQUESTED"].includes(normalizeStatus(status));
const isApprovedStatus = (status) => ["ACCEPTED", "APPROVED"].includes(normalizeStatus(status));
const isPaymentPendingStatus = (status) => normalizeStatus(status) === "PAYMENT_PENDING";
const isPaymentApprovedStatus = (status) => normalizeStatus(status) === "PAYMENT_APPROVED";
const isPaidStatus = (status) => normalizeStatus(status) === "PAID";
const isPendingVerificationPaymentStatus = (paymentStatus) => normalizePaymentStatus(paymentStatus) === "PENDING VERIFICATION";
const isPaidPaymentStatus = (paymentStatus) => normalizePaymentStatus(paymentStatus) === "PAID";
const canPayNow = (status, paymentStatus) => (isApprovedStatus(status) || isPaymentApprovedStatus(status)) && normalizePaymentStatus(paymentStatus) === "UNPAID";

const RequestTable = ({
  requests,
  isSupplierView,
  onStatusUpdate,
  onPayment,
  onDownload,
  formatCurrency,
  handleCreatePaymentRequest,
  setViewingPR,
  setPayingRequest,
  user,
  onVerifyCash
}) => {
  const statusColor = (status) => {
    switch (normalizeStatus(status)) {
      case "APPROVED":
      case "PAID":
        return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "REJECTED":
      case "PAYMENT_REJECTED":
        return "text-rose-500 bg-rose-500/10 border-rose-500/20";
      case "PAYMENT_PENDING":
        return "text-indigo-500 bg-indigo-500/10 border-indigo-500/20 animate-pulse";
      default:
        return "text-amber-500 bg-amber-500/10 border-amber-500/20";
    }
  };

  return (
    <Table columns={["Material", "Project", isSupplierView ? "Requester" : "Supplier", "Qty", "Total", "Status", "Actions"]} className="bg-card/30 backdrop-blur-sm">
      {requests.map((req) => {
        const isRequester = String(req.requesterId?._id || req.requesterId) === String(user?._id);

        return (
          <tr key={req._id} className="hover:bg-foreground/5 transition-colors">
            <td className="px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Box className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{req.material || "Bulk Order"}</p>
                  <p className="text-[10px] text-foreground-muted font-mono">{new Date(req.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </td>
            <td className="px-5 py-4 text-sm text-foreground-muted">{req.projectId?.title || "Internal"}</td>
            <td className="px-5 py-4 text-sm text-foreground-muted italic">
              {isSupplierView ? (req.requesterId?.name || "Unverified") : (req.supplierId?.name || "Partner")}
            </td>
            <td className="px-5 py-4 text-sm font-bold text-foreground">{req.quantity || "N/A"}</td>
            <td className="px-5 py-4 text-sm font-bold text-primary">{formatCurrency(req.totalAmount)}</td>
            <td className="px-5 py-4">
              <div className="flex flex-col gap-1 items-start">
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${statusColor(req.status)}`}>
                  {req.status || "Pending"}
                </span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border ${isPaidPaymentStatus(req.paymentStatus) ? 'text-emerald-500 border-emerald-500/20' : 'text-slate-400 border-border'}`}>
                  {req.paymentStatus || "Unpaid"}
                </span>
              </div>
            </td>
            <td className="px-5 py-4 text-right">
              <div className="flex justify-end gap-2 items-center">
                {(() => {
                  const actions = [];
                  const paymentStatus = normalizePaymentStatus(req.paymentStatus);

                  // 1. Supplier PR accept/decline decision
                  if (isSupplierView && isPendingStatus(req.status)) {
                    actions.push(
                      <button key="approve" type="button" onClick={() => onStatusUpdate(req._id, 'Approved')} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/20" title="Approve"><CheckCircle size={14} /></button>
                    );
                    actions.push(
                      <button key="decline" type="button" onClick={() => onStatusUpdate(req._id, 'Rejected')} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all border border-rose-500/20" title="Decline"><XCircle size={14} /></button>
                    );
                  }

                  // 2. Contractor Create Payment Request (visible to contractor/user if status is APPROVED/Accepted and paymentStatus is Unpaid)
                  if (!isSupplierView && user?.role !== "admin" && isRequester && isApprovedStatus(req.status) && normalizePaymentStatus(paymentStatus) === "UNPAID") {
                    actions.push(
                      <button
                        key="create-pr"
                        type="button"
                        onClick={() => handleCreatePaymentRequest(req._id)}
                        className="px-3 py-1.5 rounded-xl bg-primary text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                      >
                        Create Payment Request
                      </button>
                    );
                  }

                  // 3. View Payment Request (visible if status is PAYMENT_PENDING)
                  if (isPaymentPendingStatus(req.status)) {
                    actions.push(
                      <button
                        key="view-pr"
                        type="button"
                        onClick={() => setViewingPR(req)}
                        className="px-3 py-1.5 rounded-xl bg-foreground/5 text-foreground border border-border text-[9px] font-black uppercase tracking-widest transition-all hover:bg-foreground/10"
                      >
                        View Payment Request
                      </button>
                    );
                  }

                  // 4. Pay Now (visible if status is PAYMENT_APPROVED or legacy Accepted and paymentStatus is Unpaid)
                  if (!isSupplierView && user?.role !== "admin" && isRequester && canPayNow(req.status, req.paymentStatus)) {
                    actions.push(
                      <button
                        key="pay-now"
                        type="button"
                        onClick={() => setPayingRequest(req)}
                        className="px-3 py-1.5 rounded-xl bg-primary text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                      >
                        Pay Now
                      </button>
                    );
                  }

                  // 5. Supplier verification of Cash
                  if (isSupplierView && isPendingVerificationPaymentStatus(paymentStatus)) {
                    actions.push(
                      <button
                        key="verify-cash"
                        type="button"
                        onClick={() => onVerifyCash(req._id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 transition-all"
                      >
                        Verify Cash Payment
                      </button>
                    );
                  }

                  // 6. VAT Invoice / Receipt
                  if (isPaidPaymentStatus(paymentStatus) || isPaidStatus(req.status)) {
                    actions.push(
                      <button key="receipt" type="button" onClick={() => onDownload(req)} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/20" title="Receipt">
                        <Download size={14} />
                      </button>
                    );
                  }

                  if (actions.length === 0) {
                    return (
                      <span className="text-[10px] text-foreground-muted/50 italic flex items-center gap-1 select-none" key="locked">
                        <Lock size={10} /> No actions available
                      </span>
                    );
                  }
                  return actions;
                })()}
              </div>
            </td>
          </tr>
        );
      })}
    </Table>
  );
};

const RequestCard = ({
  req,
  isSupplierView,
  onStatusUpdate,
  onPayment,
  onDownload,
  formatCurrency,
  handleCreatePaymentRequest,
  setViewingPR,
  setPayingRequest,
  user,
  onVerifyCash
}) => {
  const statusColor = (status) => {
    switch (normalizeStatus(status)) {
      case "APPROVED":
      case "PAID":
        return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "REJECTED":
      case "PAYMENT_REJECTED":
        return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      case "PAYMENT_PENDING":
        return "bg-indigo-500/10 text-indigo-500 border-indigo-500/20 animate-pulse";
      default:
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    }
  };

  const isRequester = String(req.requesterId?._id || req.requesterId) === String(user?._id);

  return (
    <div className="bg-card/40 backdrop-blur-md rounded-2xl border border-border p-6 hover:border-primary/40 transition-all flex flex-col h-full shadow-xl">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 rounded-xl bg-foreground/5 flex items-center justify-center text-primary border border-border shadow-inner">
          <Box size={20} />
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${statusColor(req.status)} border`}>
            {req.status || "Pending"}
          </span>
          <span className="text-[8px] font-bold text-foreground-muted uppercase tracking-widest opacity-60">
            {new Date(req.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>

      <div className="flex-1">
        <h3 className="text-xl font-black text-foreground mb-1 truncate uppercase">{req.material || "Bulk Material"}</h3>
        <p className="text-[10px] text-foreground-muted font-bold flex items-center gap-1 uppercase tracking-widest">
          <Building2 className="w-3 h-3" />
          {req.projectId?.title || "Internal Request"}
        </p>

        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-border/50">
          <div>
            <p className="text-[8px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1 opacity-60">Quantity</p>
            <p className="text-base font-black text-foreground">{req.quantity || "Negotiable"}</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1 opacity-60">Total Value</p>
            <p className="text-base font-black text-primary">{formatCurrency(req.totalAmount)}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-border/50 flex flex-col gap-3">
        <div className="flex justify-between text-[10px] font-bold text-foreground-muted uppercase tracking-widest mb-2">
          <span>{isSupplierView ? "Requester" : "Supplier"}</span>
          <span className="text-foreground italic">{isSupplierView ? (req.requesterId?.name || "Unverified") : (req.supplierId?.name || "Partner")}</span>
        </div>

        {isSupplierView && isPendingStatus(req.status) && (
          <div className="flex gap-2">
            <button type="button" onClick={() => onStatusUpdate(req._id, 'Approved')} className="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20 animate-pulse">Accept</button>
            <button type="button" onClick={() => onStatusUpdate(req._id, 'Rejected')} className="flex-1 py-2 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all">Reject</button>
          </div>
        )}

        {!isSupplierView && user?.role !== "admin" && isRequester && isApprovedStatus(req.status) && normalizePaymentStatus(req.paymentStatus) === "UNPAID" && (
          <button
            type="button"
            onClick={() => handleCreatePaymentRequest(req._id)}
            className="w-full py-2.5 rounded-xl bg-primary text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-2"
          >
            Create Payment Request
          </button>
        )}

        {isPaymentPendingStatus(req.status) && (
          <button
            type="button"
            onClick={() => setViewingPR(req)}
            className="w-full py-2.5 rounded-xl bg-foreground/5 text-foreground border border-border text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-foreground/10 transition-all"
          >
            View Payment Request
          </button>
        )}

        {!isSupplierView && user?.role !== "admin" && isRequester && canPayNow(req.status, req.paymentStatus) && (
          <button
            type="button"
            onClick={() => setPayingRequest(req)}
            className="w-full py-2.5 rounded-xl bg-primary text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-2 animate-pulse"
          >
            Pay Now
          </button>
        )}

        {isSupplierView && isPendingVerificationPaymentStatus(req.paymentStatus) && (
          <button
            type="button"
            onClick={() => onVerifyCash(req._id)}
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2"
          >
            Verify Cash Payment
          </button>
        )}

        {(isPaidPaymentStatus(req.paymentStatus) || isPaidStatus(req.status)) && (
          <button type="button" onClick={() => onDownload(req)} className="w-full py-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2">
            <Download size={14} /> Download Receipt
          </button>
        )}
      </div>
    </div>
  );
};

const MaterialComparisonCard = ({ material, suppliers, userSession, onViewSupplier, onEdit, onDelete, formatCurrency, onRequest }) => {
  const cheapest = [...suppliers].sort((a, b) => a.price - b.price)[0];

  return (
    <div className="bg-card/40 backdrop-blur-md rounded-3xl border border-border overflow-hidden hover:shadow-[0_45px_100px_rgba(0,0,0,0.4)] transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] group">
      <div className="p-7 border-b border-border bg-gradient-to-br from-foreground/[0.03] to-transparent">
        <div className="flex justify-between items-start mb-6">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 group-hover:scale-110 transition-transform duration-700">
            <Box className="w-8 h-8 text-primary" />
          </div>
          <div className="text-right">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70">Starting at</span>
            <p className="text-3xl font-black text-foreground tracking-tighter">{formatCurrency(cheapest.price)}</p>
          </div>
        </div>
        <div>
          <h3 className="text-2xl font-black text-foreground mb-2 tracking-tight">{material?.name || "Premium Resource"}</h3>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 bg-foreground/5 rounded-full text-[10px] font-black text-foreground-muted uppercase tracking-wider border border-border">
              {material?.unit || "Unit"}
            </span>
            <span className="px-3 py-1 bg-emerald-500/10 rounded-full text-[10px] font-black text-emerald-500 uppercase tracking-wider border border-emerald-500/20">
              {suppliers.length} Active Offers
            </span>
          </div>
        </div>
      </div>

      <div className="divide-y divide-border/40">
        <div className="px-7 py-3 bg-foreground/[0.02] flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-foreground-muted/60">
          <span>Supplier Network</span>
          <span>Market Rate</span>
        </div>
        {suppliers.sort((a, b) => a.price - b.price).map((s, sIdx) => {
          const isCheapest = s._id === cheapest._id;
          const isOwn = s.supplierId?._id === userSession?._id;

          return (
            <div
              key={s._id}
              className={`px-7 py-5 flex items-center justify-between hover:bg-foreground/[0.04] transition-all duration-500 ${isOwn ? 'bg-primary/5 border-l-4 border-primary' : ''} animate-in fade-in slide-in-from-right-4 duration-500`}
              style={{ animationDelay: `${sIdx * 50}ms` }}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${isCheapest ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-foreground/5 text-foreground-muted border-border'}`}>
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onViewSupplier(s.supplierId)}
                      className="text-base font-black text-foreground hover:text-primary transition-all tracking-tight"
                    >
                      {s.supplierId?.name || "Global Partner"}
                    </button>
                    {isCheapest && (
                      <span className="text-[9px] font-black bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full border border-emerald-500/20 uppercase tracking-tighter">
                        Lead Partner
                      </span>
                    )}
                    {isOwn && (
                      <span className="text-[9px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 uppercase tracking-tighter">
                        Your Listing
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-foreground-muted font-medium flex items-center gap-1.5 mt-0.5 opacity-70">
                    <MapPin className="w-3 h-3 text-primary/60" />
                    {s.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <div className="text-right">
                  <p className={`text-lg font-black tracking-tight ${isCheapest ? 'text-emerald-500' : 'text-foreground'}`}>
                    {formatCurrency(s.price)}
                  </p>
                  <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest opacity-50">per {material?.unit || "unit"}</p>
                </div>
                {isOwn ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => onEdit(s)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white transition-all duration-300">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(s._id)} className="w-9 h-9 flex items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all duration-300">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : userSession?.role !== "client" ? (
                  <button
                    onClick={() => onRequest(s)}
                    className="btn btn-primary py-2 px-5 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary/10 active:scale-95 transition-all"
                  >
                    Procure
                  </button>
                ) : (
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground-muted/40 px-2">Read Only</span>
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
