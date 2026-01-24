import React, { useEffect, useState, useCallback } from "react";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import { getPurchaseRequests, updatePurchaseRequest } from "../../services/dashboardService.js";
import {
  FaFileInvoice,
  FaCheckCircle,
  FaExclamationCircle,
  FaUser,
  FaBuilding,
  FaBox,
  FaLayerGroup,
  FaTruck,
  FaChevronRight,
  FaClock,
  FaTimesCircle
} from "react-icons/fa";

const PurchaseRequests = () => {
  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState(user?.role === 'supplier' ? 'incoming' : 'outgoing');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPurchaseRequests(token);
      const rArr = Array.isArray(res) ? res : (res.purchaseRequests || []);
      setRequests(rArr);
    } catch (err) {
      setError("Failed to sync procurement data.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateStatus = async (id, status) => {
    try {
      await updatePurchaseRequest(token, id, { status });
      fetchData();
    } catch (err) {
      setError("Action failed. Please verify connection.");
    }
  };

  const incomingRequests = requests.filter(r => {
    // Admins see everything
    if (user?.role === 'admin') return true;

    // Suppliers see requests where they are the supplier
    const sId = r.supplierId?._id || r.supplierId;
    return String(sId) === String(user?._id);
  });

  if (loading) return <Loading message="Syncing Material Pipeline..." />;

  const displayRequests = incomingRequests;

  return (
    <div className="min-h-screen bg-background text-foreground animate-fade-in font-sans">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-10">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                Incoming Orders
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-gray-500 mt-2 text-lg font-medium">Fulfill and manage your material sales queue</p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12">
            <OverviewCard label="Total Orders" value={displayRequests.length} icon={<FaFileInvoice />} color="text-primary" bg="bg-primary/5" />
            <OverviewCard label="Pending Action" value={displayRequests.filter(r => r.status === 'Pending' || !r.status).length} icon={<FaClock />} color="text-amber-500" bg="bg-amber-500/5" />
            <OverviewCard label="Market Share" value={displayRequests.filter(r => r.status === 'Approved').length} icon={<FaCheckCircle />} color="text-emerald-500" bg="bg-emerald-500/5" />
            <OverviewCard label="Order Attrition" value={displayRequests.filter(r => r.status === 'Rejected').length} icon={<FaTimesCircle />} color="text-rose-500" bg="bg-rose-500/5" />
          </div>
        </header>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {displayRequests.length === 0 ? (
            <div className="col-span-full py-40 card border-dashed border-white/10 text-center bg-white/[0.01]">
              <p className="text-6xl mb-4 opacity-10">{activeTab === 'incoming' ? '📥' : '📤'}</p>
              <h3 className="text-xl font-bold text-gray-500 italic">
                {activeTab === 'incoming' ? 'No incoming requests found' : 'You haven\'t initiated any requests'}
              </h3>
              <p className="text-gray-600 mt-2 text-sm uppercase tracking-tighter font-bold">Material pipeline is currently empty</p>
            </div>
          ) : (
            displayRequests.map((req, idx) => (
              <RequestCard
                key={req._id || idx}
                req={req}
                isSupplierView={activeTab === 'incoming'}
                onStatusUpdate={handleUpdateStatus}
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
};

const OverviewCard = ({ label, value, icon, color, bg }) => (
  <div className={`card ${bg} border border-white/5 p-6 md:p-8 flex flex-col gap-2 relative overflow-hidden group hover:border-primary/20 transition-all`}>
    <div className={`text-2xl md:text-3xl font-black ${color} z-10 animate-fade-in`}>{value}</div>
    <div className="text-[9px] md:text-[10px] font-bold text-gray-500 uppercase tracking-widest z-10">{label}</div>
    <div className={`absolute -right-4 -bottom-4 text-7xl opacity-5 transform group-hover:scale-110 transition-transform ${color}`}>
      {icon}
    </div>
  </div>
);

const RequestCard = ({ req, isSupplierView, onStatusUpdate }) => {
  const statusColor = (status) => {
    switch (status) {
      case "Approved": return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
      case "Rejected": return "bg-rose-500/10 text-rose-500 border-rose-500/20";
      default: return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    }
  };

  return (
    <div className="card p-0 overflow-hidden border-white/5 hover:border-primary/40 group transform transition-all hover:-translate-y-2 flex flex-col h-full bg-neutral-900/40 text-left shadow-2xl">
      <div className="p-8 space-y-6 flex-1">
        <div className="flex justify-between items-start">
          <div className="w-14 h-14 rounded-3xl bg-white/5 flex items-center justify-center text-primary border border-white/10 shadow-inner group-hover:scale-110 transition-transform">
            <FaBox size={24} />
          </div>
          <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.1em] ${statusColor(req.status)} border`}>
            {req.status || "Pending"}
          </span>
        </div>

        <div>
          <h3 className="text-2xl font-black leading-tight mb-2 truncate text-white uppercase group-hover:text-primary transition-colors">
            {req.material || "Bulk Material"}
          </h3>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest">
            <FaLayerGroup className="text-primary/40" />
            <span className="truncate">{req.projectId?.title || "Internal Asset Request"}</span>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-white/5">
          <DetailLine icon={<FaUser />} label="Requested By" value={req.requesterId?.name} />
          <DetailLine icon={<FaBuilding />} label="Sourcing From" value={req.supplierId?.name || "Global Network"} />
        </div>

        <div className="bg-primary/5 p-5 rounded-2xl border border-primary/10 mt-auto">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-[8px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Order Volume</p>
              <p className="text-lg font-black text-white">{req.quantity || "Negotiable"}</p>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Contract Value</p>
              <p className="text-lg font-black text-emerald-500">NPR {req.totalAmount?.toLocaleString() || "0"}</p>
            </div>
          </div>
        </div>

        {isSupplierView && (req.status === 'Pending' || !req.status) && (
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => onStatusUpdate(req._id, 'Approved')}
              className="btn btn-primary flex-1 py-4 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 hover:scale-[1.02] transition-transform"
            >
              Verify & Accept
            </button>
            <button
              onClick={() => onStatusUpdate(req._id, 'Rejected')}
              className="btn bg-rose-600/10 text-rose-500 border border-rose-500/20 flex-1 py-4 text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all"
            >
              Reject
            </button>
          </div>
        )}
      </div>

      <div className="px-8 py-4 bg-white/[0.02] border-t border-white/5 flex justify-between items-center group-hover:bg-primary/5 transition-colors">
        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-[0.2em]">Procurement Log</span>
        <div className="flex items-center gap-1.5 text-xs text-primary font-black uppercase">
          <span className="opacity-40">Ref:</span>
          <span>{req._id?.slice(-8).toUpperCase()}</span>
          <FaChevronRight className="w-2.5 h-2.5" />
        </div>
      </div>
    </div>
  );
};

const DetailLine = ({ icon, label, value }) => (
  <div className="flex items-center gap-3">
    <div className="w-5 h-5 rounded bg-white/5 border border-white/10 flex items-center justify-center text-[10px] text-primary/60">
      {icon}
    </div>
    <div className="flex flex-col">
      <span className="text-[8px] font-black text-gray-600 uppercase tracking-widest leading-none mb-1">{label}</span>
      <span className="text-xs font-bold text-gray-300 truncate leading-none">{value || "Unverified Partner"}</span>
    </div>
  </div>
);

export default PurchaseRequests;
