import React, { useEffect, useState, useCallback, useContext } from "react";
import {
  BuildingOfficeIcon,
  EnvelopeIcon,
  PhoneIcon,
  UserIcon,
  ShieldCheckIcon,
  StarIcon,
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  TagIcon,
  XMarkIcon,
  BriefcaseIcon,
  ArrowRightIcon,
  TruckIcon
} from "@heroicons/react/24/outline";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getSuppliers } from "../../services/resourceService.js";
import { getPurchaseRequests, updatePurchaseRequest } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { FolderSearch } from "lucide-react";

const Suppliers = () => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("directory");
  const [suppliers, setSuppliers] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // ✅ FIXED (removed spaces)
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedStatus, setSelectedStatus] = useState("All Status");

  const [viewingSupplier, setViewingSupplier] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [suppRes, reqRes] = await Promise.all([
        getSuppliers(token),
        getPurchaseRequests(token)
      ]);

      // ✅ SAFE HANDLING
      setSuppliers(Array.isArray(suppRes?.data) ? suppRes.data : []);

      const rArr = Array.isArray(reqRes)
        ? reqRes
        : Array.isArray(reqRes?.purchaseRequests)
          ? reqRes.purchaseRequests
          : [];

      setRequests(rArr);
    } catch (err) {
      setError("Failed to fetch data.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    let result = [...suppliers];

    // ✅ TRIM SEARCH
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter(
        s =>
          s?.name?.toLowerCase().includes(query) ||
          s?.company?.toLowerCase().includes(query)
      );
    }

    if (selectedCategory !== "All Categories") {
      result = result.filter(s => s?.category === selectedCategory);
    }

    if (selectedStatus !== "All Status") {
      result = result.filter(s => s?.status === selectedStatus);
    }

    setFilteredSuppliers(result);
  }, [suppliers, searchQuery, selectedCategory, selectedStatus]);

  const handleUpdateStatus = async (id, status) => {
    try {
      await updatePurchaseRequest(token, id, { status });
      fetchData();
    } catch (err) {
      setError("Failed to update request status.");
    }
  };

  const categories = [
    "All Categories",
    ...new Set(suppliers.map(s => s?.category).filter(Boolean))
  ];

  const statuses = ["All Status", "Active", "Pending", "Verified"];

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;
  if (loading) return <Loading message="Syncing Supplier Network..." />;

  return (
    <div className="animate-fade-in">
      <main className="max-w-7xl mx-auto py-4">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-10">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                Supplier Hub
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-lg">Manage procurement and supplier connections</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 animate-fade-in text-left">
            <OverviewCard label="Total Suppliers" value={suppliers.length} icon={<UserIcon />} color="text-primary" bg="bg-primary/5" />
            <OverviewCard label="Active Status" value={suppliers.filter(s => s.status === 'Active').length} icon={<ShieldCheckIcon />} color="text-emerald-500" bg="bg-emerald-500/5" />
            <OverviewCard label="Network Reach" value={categories.length - 1} icon={<BriefcaseIcon />} color="text-blue-500" bg="bg-blue-500/5" />
            <OverviewCard label="Global Partners" value={suppliers.filter(s => s.isGlobal).length || "20+"} icon={<TruckIcon />} color="text-amber-500" bg="bg-amber-500/5" />
          </div>

          <div className="card p-8 bg-foreground/5 border border-border rounded-3xl mb-8 group hover:border-primary/20 transition-all flex flex-col lg:flex-row gap-6">
            <div className="flex-1 relative group-focus-within:text-primary transition-colors">
              {!searchQuery && (
                <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-foreground-muted pointer-events-none transition-colors" />
              )}
              <input
                type="text"
                placeholder="       Search directory by name, company or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full ${!searchQuery ? 'pl-12' : 'pl-6'} pr-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all font-semibold text-sm`}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 lg:w-96">
              <div className="relative">
                <AdjustmentsHorizontalIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="w-full pl-10 pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all font-bold text-[10px] uppercase tracking-widest cursor-pointer appearance-none">
                  {statuses.map(s => <option key={s} value={s} className="bg-gray-950 font-sans">{s}</option>)}
                </select>
              </div>

              <div className="relative">
                <TagIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} className="w-full pl-10 pr-4 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all font-bold text-[10px] uppercase tracking-widest cursor-pointer appearance-none">
                  {categories.map(c => <option key={c} value={c} className="bg-gray-950 font-sans">{c}</option>)}
                </select>
              </div>
            </div>
          </div>
        </header>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in">
          {filteredSuppliers.length === 0 ? (
            <div className="col-span-full py-40 card border-dashed border-border text-center bg-foreground/5 flex flex-col items-center justify-center">
              <div className="mb-4 opacity-20 text-primary">
                <FolderSearch size={64} />
              </div>
              <h3 className="text-xl font-bold text-foreground-muted">Directory entry not found</h3>
            </div>
          ) : (
            filteredSuppliers.map(supplier => (
              <SupplierCard key={supplier._id} supplier={supplier} onClick={() => setViewingSupplier(supplier)} />
            ))
          )}
        </div>

        {/* Supplier Modal */}
        {viewingSupplier && (
          <div className="fixed inset-0 z-[5000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in text-left">
            <div className="card max-w-lg w-full p-0 overflow-hidden border-border shadow-3xl animate-scale-in bg-card max-h-[90vh] flex flex-col">
              <div className="relative h-32 md:h-44 bg-gradient-to-br from-primary to-orange-600 p-6 md:p-10 flex items-end shrink-0">
                <button onClick={() => setViewingSupplier(null)} className="absolute top-4 right-4 md:top-6 md:right-6 p-2 text-foreground/50 hover:text-foreground hover:bg-foreground/5 rounded-xl transition-all"><XMarkIcon className="w-6 h-6" /></button>
                <div>
                  <p className="text-[8px] md:text-[10px] font-black text-foreground/50 uppercase tracking-[0.2em] mb-1 md:mb-2">Verified Professional</p>
                  <h2 className="text-2xl md:text-4xl font-black text-foreground tracking-tight leading-none truncate">{viewingSupplier.name}</h2>
                  <p className="text-foreground/70 text-xs md:text-sm font-bold mt-1 md:mt-2 truncate">{viewingSupplier.company || "Enterprise Solutions"}</p>
                </div>
              </div>
              <div className="p-6 md:p-10 space-y-8 md:space-y-10 overflow-y-auto">
                <div className="space-y-5 md:space-y-6">
                  <ContactItem icon={<EnvelopeIcon />} label="Official Email" value={viewingSupplier.email} />
                  <ContactItem icon={<PhoneIcon />} label="Contact Number" value={viewingSupplier.phone || "Not provided"} />
                  <ContactItem icon={<TagIcon />} label="Dispatch Category" value={viewingSupplier.category || "General Construction"} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <a href={`tel:${viewingSupplier.phone}`} className="btn btn-primary py-4 md:py-5 font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 flex items-center justify-center gap-2"><PhoneIcon className="w-4 h-4" /> Call</a>
                  <a href={`mailto:${viewingSupplier.email}`} className="btn btn-secondary py-4 md:py-5 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2"><EnvelopeIcon className="w-4 h-4" /> Message</a>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const OverviewCard = ({ label, value, icon, color, bg }) => (
  <div className={`card ${bg} border border-border p-8 flex flex-col gap-2 relative overflow-hidden group hover:border-primary/20 transition-all`}>
    <div className={`text-2xl font-bold ${color} z-10 animate-fade-in`}>{value}</div>
    <div className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest z-10">{label}</div>
    <div className={`absolute -right-4 -bottom-4 text-7xl opacity-5 transform group-hover:scale-110 transition-transform ${color}`}>
      {React.cloneElement(icon, { className: "w-20 h-20" })}
    </div>
  </div>
);

const SupplierCard = ({ supplier, onClick }) => (
  <div className="card p-0 overflow-hidden border-border hover:border-primary/40 group transform transition-all hover:scale-[1.02] shadow-xl bg-card flex flex-col h-full text-left">
    <div className="p-8 space-y-6 flex-1">
      <div className="flex justify-between items-start">
        <div className="w-14 h-14 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary border border-border group-hover:bg-primary/20 transition-all shadow-inner">
          <BuildingOfficeIcon className="w-7 h-7" />
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border ${supplier.status === 'Active' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-amber-500/10 text-amber-500 border-amber-500/20'}`}>
            {supplier.status || 'Active'}
          </span>
          <div className="flex items-center gap-1 text-amber-500">
            <StarIcon className="w-3 h-3 fill-current" />
            <span className="text-xs font-bold">{supplier.rating || "4.8"}</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-2xl font-bold text-foreground leading-tight transition-colors mb-1">{supplier.name}</h3>
        <p className="text-foreground-muted font-bold text-xs uppercase tracking-widest">{supplier.company || "General Contractor"}</p>
      </div>

      <div className="space-y-4 pt-4 border-t border-border">
        <div className="flex items-center gap-3 text-sm text-foreground-muted font-bold">
          <EnvelopeIcon className="w-4 h-4 text-primary/40" />
          <span className="truncate">{supplier.email}</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-foreground-muted font-bold">
          <PhoneIcon className="w-4 h-4 text-primary/40" />
          <span>{supplier.phone || "Contact not listed"}</span>
        </div>
      </div>
    </div>

    <button
      onClick={onClick}
      className="px-8 py-6 bg-foreground/5 border-t border-border flex items-center justify-between group-hover:bg-primary/5 transition-colors mt-auto text-xs font-bold uppercase tracking-widest text-foreground-muted group-hover:text-primary"
    >
      View Full Profile
      <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-2" />
    </button>
  </div>
);

const RequestCard = ({ req, isOwner, onStatusUpdate }) => (
  <div className="card p-0 overflow-hidden border-border hover:border-primary/40 group transition-all bg-card flex flex-col h-full text-left">
    <div className="p-8 space-y-6 flex-1">
      <div className="flex justify-between items-start">
        <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary border border-border group-hover:bg-primary/20 transition-all">
          <TruckIcon className="w-6 h-6" />
        </div>
        <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${req.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
          req.status === 'Rejected' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
            'bg-amber-500/10 text-amber-500 border-amber-500/20'
          }`}>
          {req.status || 'Pending'}
        </span>
      </div>

      <div>
        <h3 className="text-xl font-bold leading-tight line-clamp-1 text-foreground uppercase">{req.material || "Bulk Order"}</h3>
        <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest mt-1">Ref: {req.projectId?.title || "Construction Supply"}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
        <div>
          <p className="text-[8px] font-bold text-gray-600 uppercase">Quantity</p>
          <p className="text-sm font-bold text-gray-300">{req.quantity || "Negotiable"}</p>
        </div>
        <div>
          <p className="text-[8px] font-bold text-gray-600 uppercase">Value</p>
          <p className="text-sm font-bold text-primary">NPR {req.totalAmount || "0"}</p>
        </div>
      </div>

      {isOwner && req.status === 'Pending' && (
        <div className="flex gap-2 pt-4">
          <button onClick={() => onStatusUpdate(req._id, 'Approved')} className="btn btn-primary flex-1 py-4 text-[10px] font-black uppercase tracking-widest">Accept</button>
          <button onClick={() => onStatusUpdate(req._id, 'Rejected')} className="btn btn-secondary flex-1 py-4 text-[10px] font-black uppercase tracking-widest">Reject</button>
        </div>
      )}
    </div>
    <div className="px-8 py-4 bg-foreground/5 border-t border-border flex justify-between items-center group-hover:bg-primary/5 transition-all">
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full bg-foreground/5 flex items-center justify-center border border-border"><UserIcon className="w-3 h-3 text-foreground-muted" /></div>
        <span className="text-[9px] font-bold text-foreground-muted uppercase">{req.requesterId?.name || "Requesting Party"}</span>
      </div>
      <span className="text-[10px] font-black text-gray-800">REQ-{req._id?.slice(-4).toUpperCase() || "NEW"}</span>
    </div>
  </div>
);

const ContactItem = ({ icon, label, value }) => (
  <div className="flex items-center gap-5">
    <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary shrink-0 border border-border shadow-inner">
      {React.cloneElement(icon, { className: "w-6 h-6" })}
    </div>
    <div>
      <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.1em] mb-1">{label}</p>
      <p className="text-base font-bold text-gray-100">{value}</p>
    </div>
  </div>
);

export default Suppliers;