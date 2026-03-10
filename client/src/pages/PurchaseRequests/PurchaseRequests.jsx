import React, { useEffect, useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { getPurchaseRequests, updatePurchaseRequest, initiateKhaltiPayment } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import PaymentModal from "../../components/ui/modals/PaymentModal.jsx";
import { FaFileInvoice, FaCheckCircle, FaExclamationCircle, FaUser, FaBuilding, FaBox, FaLayerGroup, FaTruck, FaChevronRight, FaClock, FaTimesCircle, FaDownload, FaList, FaThLarge } from "react-icons/fa";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import { Inbox, Send } from "lucide-react";

const PurchaseRequests = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState(user?.role === 'supplier' ? 'incoming' : 'outgoing');
  const [viewMode, setViewMode] = useState('table'); // 'card' or 'table'
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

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

  const handleUpdateStatus = async (id, update) => {
    try {
      const payload = typeof update === 'string' ? { status: update } : update;
      await updatePurchaseRequest(token, id, payload);
      fetchData();
    } catch (err) {
      setError("Action failed. Please verify connection.");
    }
  };

  const handlePayment = (req) => {
    setSelectedRequest(req);
    setIsPaymentModalOpen(true);
  };

  const handleMethodSelection = async (method) => {
    if (!selectedRequest) return;

    setPaymentProcessing(true);

    if (method === "Khalti") {
      try {
        const res = await initiateKhaltiPayment(token, selectedRequest._id);
        if (res.payment_url) {
          window.location.href = res.payment_url;
          return; // Redirecting, stay in loading state
        } else {
          setError(res.error || "Payment initiation failed.");
          setIsPaymentModalOpen(false);
        }
      } catch (err) {
        setError("Payment initiation failed. Please try again.");
        setIsPaymentModalOpen(false);
      } finally {
        setPaymentProcessing(false);
      }
    } else if (method === "Cash") {
      try {
        await updatePurchaseRequest(token, selectedRequest._id, {
          paymentMethod: "Cash",
          paymentStatus: "Pending Verification"
        });
        setSuccessMessage(`Cash payment request for ${selectedRequest.material} has been sent!`);
        generateReceipt(selectedRequest);
        fetchData();
        setTimeout(() => navigate("/dashboard/receipts"), 1500);
        setIsPaymentModalOpen(false);
      } catch (err) {
        setError("Failed to update payment status.");
        setIsPaymentModalOpen(false);
      } finally {
        setPaymentProcessing(false);
      }
    }
  };

  const handleDownloadReceipt = (req) => {
    generateReceipt(req);
  };

  const displayRequests = requests.filter(r => {
    if (user?.role === 'admin') return true;

    const sId = r.supplierId?._id || r.supplierId;
    const rId = r.requesterId?._id || r.requesterId;

    if (activeTab === 'incoming') return String(sId) === String(user?._id);
    return String(rId) === String(user?._id);
  });

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized Access</p>;
  if (loading) return <Loading message="Syncing Material Pipeline..." />;

  return (
    <div className="animate-fade-in">
      <main className="max-w-7xl mx-auto py-4">

        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 mb-10">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                {activeTab === 'incoming' ? 'Incoming Orders' : 'My Requests'}
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
              </h1>
              <p className="text-foreground-muted mt-2 text-lg font-medium">
                {activeTab === 'incoming' ? 'Fulfill and manage your material sales queue' : 'Track and manage your material procurement'}
              </p>
            </div>

            <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/10">
              <button
                onClick={() => setActiveTab('incoming')}
                className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'incoming' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
              >
                Incoming
              </button>
              <button
                onClick={() => setActiveTab('outgoing')}
                className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'outgoing' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
              >
                Outgoing
              </button>
            </div>

            <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/10 ml-0 lg:ml-4">
              <button
                onClick={() => setViewMode('card')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'card' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                title="Card View"
              >
                <FaThLarge size={16} />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'table' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground-muted hover:text-white'}`}
                title="Table View"
              >
                <FaList size={16} />
              </button>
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
        {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}

        <div>
          {displayRequests.length === 0 ? (
            <div className="py-40 card border-dashed border-white/10 text-center bg-white/[0.01]">
              <div className="mb-4 opacity-10 text-primary">
                {activeTab === 'incoming' ? <Inbox size={64} /> : <Send size={64} />}
              </div>
              <h3 className="text-xl font-bold text-foreground-muted italic">
                {activeTab === 'incoming' ? 'No incoming requests found' : 'You haven\'t initiated any requests'}
              </h3>
              <p className="text-gray-600 mt-2 text-sm uppercase tracking-tighter font-bold">Material pipeline is currently empty</p>
            </div>
          ) : viewMode === 'card' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {displayRequests.map((req, idx) => (
                <RequestCard
                  key={req._id || idx}
                  req={req}
                  isSupplierView={activeTab === 'incoming'}
                  onStatusUpdate={handleUpdateStatus}
                  onPayment={handlePayment}
                  onDownload={handleDownloadReceipt}
                  currentUserId={user?._id}
                />
              ))}
            </div>
          ) : (
            <RequestTable
              requests={displayRequests}
              isSupplierView={activeTab === 'incoming'}
              onStatusUpdate={handleUpdateStatus}
              onPayment={handlePayment}
              onDownload={handleDownloadReceipt}
            />
          )}
        </div>

        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          onSelectMethod={handleMethodSelection}
          amount={selectedRequest?.totalAmount}
          materialName={selectedRequest?.material}
          loading={paymentProcessing}
        />
      </main>
    </div>
  );
};

const OverviewCard = ({ label, value, icon, color, bg }) => (
  <div className={`card ${bg} border border-white/5 p-6 md:p-8 flex flex-col gap-2 relative overflow-hidden group hover:border-primary/20 transition-all`}>
    <div className={`text-2xl md:text-3xl font-black ${color} z-10 animate-fade-in`}>{value}</div>
    <div className="text-[9px] md:text-[10px] font-bold text-foreground-muted uppercase tracking-widest z-10">{label}</div>
    <div className={`absolute -right-4 -bottom-4 text-7xl opacity-5 transform group-hover:scale-110 transition-transform ${color}`}>
      {icon}
    </div>
  </div>
);

const RequestTable = ({ requests, isSupplierView, onStatusUpdate, onPayment, onDownload }) => {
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
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">{isSupplierView ? "Requester" : "Supplier"}</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Date</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Volume</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Value (NPR)</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Status</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {requests.map((req) => (
            <tr key={req._id} className="hover:bg-white/[0.01] transition-colors group">
              <td className="px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary border border-primary/20 group-hover:scale-110 transition-transform">
                    <FaBox size={14} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white uppercase truncate max-w-[150px]">{req.material || "Bulk Material"}</p>
                  </div>
                </div>
              </td>
              <td className="px-6 py-5">
                <span className="text-xs font-medium text-gray-400 truncate max-w-[150px] block">{req.projectId?.title || "Internal Asset"}</span>
              </td>
              <td className="px-6 py-5">
                <span className="text-xs font-medium text-gray-400 italic">
                  {isSupplierView ? (req.requesterId?.name || "Unverified") : (req.supplierId?.name || "Global Partner")}
                </span>
              </td>
              <td className="px-6 py-5">
                <span className="text-xs font-bold text-foreground-muted font-mono">
                  {new Date(req.createdAt).toLocaleString()}
                </span>
              </td>
              <td className="px-6 py-5">
                <span className="text-sm font-black text-white">{req.quantity || "N/A"}</span>
              </td>
              <td className="px-6 py-5">
                <span className="text-sm font-black text-emerald-500 font-mono">{req.totalAmount?.toLocaleString()}</span>
              </td>
              <td className="px-6 py-5">
                <div className="flex flex-col gap-1 items-start">
                  <span className={`px-2 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${statusColor(req.status)}`}>
                    {req.status || "Pending"}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[7px] font-bold uppercase tracking-tighter border ${req.paymentStatus === 'Paid' ? 'text-emerald-500 bg-emerald-500/5 border-emerald-500/20' :
                    req.paymentStatus === 'Pending Verification' ? 'text-amber-500 bg-amber-500/5 border-amber-500/20' :
                      'text-rose-500 bg-rose-500/5 border-rose-500/20'
                    }`}>
                    {req.paymentStatus || "Unpaid"}
                  </span>
                </div>
              </td>
              <td className="px-6 py-5 text-right">
                <div className="flex justify-end gap-2">
                  {isSupplierView && (req.status === 'Pending' || !req.status) && (
                    <>
                      <button onClick={() => onStatusUpdate(req._id, 'Approved')} className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/20" title="Accept">
                        <FaCheckCircle size={14} />
                      </button>
                      <button onClick={() => onStatusUpdate(req._id, 'Rejected')} className="p-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all border border-rose-500/20" title="Reject">
                        <FaTimesCircle size={14} />
                      </button>
                    </>
                  )}
                  {isSupplierView && req.paymentStatus === 'Pending Verification' && (
                    <button onClick={() => onStatusUpdate(req._id, { paymentStatus: 'Paid' })} className="px-3 py-2 rounded-lg bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-transform flex items-center gap-2 shadow-lg shadow-emerald-500/20">
                      Confirm Cash
                    </button>
                  )}
                  {!isSupplierView && req.status === 'Approved' && req.paymentStatus !== 'Paid' && req.paymentStatus !== 'Pending Verification' && (
                    <button onClick={() => onPayment(req)} className="px-4 py-2 rounded-lg bg-purple-600 text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-transform flex items-center gap-2 shadow-lg shadow-purple-500/20">
                      <img src="https://khalti.com/static/img/logo1.png" alt="" className="h-3 brightness-0 invert" />
                      Pay
                    </button>
                  )}
                  {(req.paymentStatus === 'Paid' || (req.paymentMethod === 'Cash' && req.paymentStatus === 'Pending Verification')) && (
                    <button onClick={() => onDownload(req)} className="p-2 rounded-lg bg-emerald-600 text-white hover:scale-110 transition-transform shadow-lg shadow-emerald-500/20" title="Download Receipt">
                      <FaDownload size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const RequestCard = ({ req, isSupplierView, onStatusUpdate, onPayment, onDownload }) => {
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
          <div className="flex flex-col items-end gap-2">
            <span className={`px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.1em] ${statusColor(req.status)} border`}>
              {req.status || "Pending"}
            </span>
            <span className="text-[8px] font-bold text-foreground-muted bg-white/5 px-2 py-0.5 rounded border border-white/5 uppercase">
              {new Date(req.createdAt).toLocaleString()}
            </span>
            {req.paymentStatus === 'Paid' ? (
              <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-500 text-[8px] font-bold uppercase tracking-tighter border border-emerald-500/20">
                Paid
              </span>
            ) : req.paymentStatus === 'Pending Verification' ? (
              <span className="px-2 py-1 rounded bg-amber-500/10 text-amber-500 text-[8px] font-bold uppercase tracking-tighter border border-amber-500/20">
                Verifying Cash
              </span>
            ) : (
              <span className="px-2 py-1 rounded bg-rose-500/10 text-rose-500 text-[8px] font-bold uppercase tracking-tighter border border-rose-500/20">
                Unpaid
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-2xl font-black leading-tight mb-2 truncate text-white uppercase group-hover:text-primary transition-colors">
            {req.material || "Bulk Material"}
          </h3>
          <div className="flex items-center gap-2 text-xs font-bold text-foreground-muted uppercase tracking-widest">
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
              <p className="text-[8px] font-bold text-foreground-muted uppercase tracking-[0.2em] mb-1">Order Volume</p>
              <p className="text-lg font-black text-white">{req.quantity || "Negotiable"}</p>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-bold text-foreground-muted uppercase tracking-[0.2em] mb-1">Contract Value</p>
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

        {!isSupplierView && req.status === 'Approved' && req.paymentStatus !== 'Paid' && req.paymentStatus !== 'Pending Verification' && (
          <div className="pt-2">
            <button
              onClick={() => onPayment(req)}
              className="btn bg-purple-600 text-white w-full py-4 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-purple-500/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
            >
              <img src="https://khalti.com/static/img/logo1.png" alt="Khalti" className="h-4 brightness-0 invert" />
              Pay NPR {req.totalAmount?.toLocaleString()}
            </button>
          </div>
        )}

        {isSupplierView && req.paymentStatus === 'Pending Verification' && (
          <div className="pt-2">
            <button
              onClick={() => onStatusUpdate(req._id, { paymentStatus: 'Paid' })}
              className="btn bg-emerald-600 text-white w-full py-4 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/20 hover:scale-[1.02] transition-transform"
            >
              Confirm Cash Receipt
            </button>
          </div>
        )}

        {(req.paymentStatus === 'Paid' || (req.paymentMethod === 'Cash' && req.paymentStatus === 'Pending Verification')) && (
          <div className="pt-2">
            <button
              onClick={() => onDownload(req)}
              className="btn bg-emerald-600 text-white w-full py-4 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-emerald-500/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
            >
              <FaDownload />
              Download Receipt
            </button>
          </div>
        )}
      </div>

      <div className="px-8 py-4 bg-white/[0.02] border-t border-white/5 flex justify-between items-center group-hover:bg-primary/5 transition-colors">
        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-[0.2em]">Procurement Log</span>
        <div className="flex items-center gap-1.5 text-xs text-primary font-black uppercase">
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
