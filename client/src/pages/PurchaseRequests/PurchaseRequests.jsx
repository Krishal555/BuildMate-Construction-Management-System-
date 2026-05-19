import React, { useEffect, useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { usePermissions } from "../../hooks/usePermissions.js";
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
  getPurchaseRequests,
  acceptPurchaseRequest,
  rejectPurchaseRequest,
  processCashPayment,
  verifyCashPayment,
  generateReceipt,
  deletePurchaseRequest
} from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import {
  FaCheckCircle, FaClock, FaTimesCircle, FaDownload,
  FaMoneyBillWave, FaFileInvoiceDollar, FaExchangeAlt,
  FaBoxes, FaClipboardList, FaLock, FaExternalLinkAlt
} from "react-icons/fa";
import { Inbox, Send, ShieldCheck, ArrowRightLeft } from "lucide-react";

/* ---------------- BADGES & STYLING MAPS ---------------- */
const STAGE_MAP = {
  Requested: {
    label: "Pending Approval",
    class: "bg-amber-500/10 text-amber-500 border-amber-500/25",
    icon: <FaClock className="animate-pulse" size={12} />
  },
  Accepted: {
    label: "Approved & Awaiting Payment",
    class: "bg-blue-500/10 text-blue-500 border-blue-500/25",
    icon: <ShieldCheck size={12} />
  },
  Rejected: {
    label: "Declined",
    class: "bg-rose-500/10 text-rose-500 border-rose-500/25",
    icon: <FaTimesCircle size={12} />
  },
  Paid: {
    label: "Settled & Dispatched",
    class: "bg-emerald-500/10 text-emerald-500 border-emerald-500/25",
    icon: <FaCheckCircle size={12} />
  }
};

const PAYMENT_MAP = {
  Unpaid: {
    label: "Awaiting Payment",
    class: "bg-amber-500/10 text-amber-500 border-amber-500/25"
  },
  Paid: {
    label: "Paid & Settled",
    class: "bg-emerald-500/10 text-emerald-500 border-emerald-500/25"
  },
  "Pending Verification": {
    label: "Verification Pending",
    class: "bg-indigo-500/10 text-indigo-500 border-indigo-500/25 animate-pulse"
  }
};

const fmtNPR = (n) => `NPR ${(n || 0).toLocaleString()}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";

const PurchaseRequests = () => {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [filterStage, setFilterStage] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmDialog, setConfirmDialog] = useState(null); // { title, message, onConfirm, variant }

  const triggerAccept = (id) => {
    const req = requests.find(r => r._id === id);
    if (!verifyAction("approve_procurement", req?.projectId)) return;
    setConfirmDialog({
      title: "Approve Purchase Request",
      message: "Are you sure you want to approve this purchase request? This will generate a formal invoice and notify the contractor to settle payment.",
      variant: "primary",
      onConfirm: () => handleAcceptRequest(id)
    });
  };

  const triggerCashPayment = (req) => {
    if (!verifyAction("pay", req?.projectId)) return;
    setConfirmDialog({
      title: "Initiate Cash Payment",
      message: "Are you sure you want to log a cash payment? This will prompt the supplier to verify receipt upon delivery.",
      variant: "primary",
      onConfirm: () => handleCashPayment(req)
    });
  };

  const triggerVerifyCash = (id) => {
    const req = requests.find(r => r._id === id);
    if (!verifyAction("verify_procurement", req?.projectId)) return;
    setConfirmDialog({
      title: "Verify Cash Receipt",
      message: "Are you sure you want to verify receipt of this cash payment? This will mark the transaction as fully paid and update the project warehouse stock.",
      variant: "success",
      onConfirm: () => handleVerifyCashPayment(id)
    });
  };

  const handleCancelRequest = async (id) => {
    const req = requests.find(r => r._id === id);
    if (!verifyAction("delete", req?.projectId)) return;
    setConfirmDialog({
      title: "Cancel Purchase Request",
      message: "Are you sure you want to cancel this purchase request? This action is permanent and will remove it from the active ledger.",
      variant: "danger",
      onConfirm: async () => {
        setActionLoading(true);
        try {
          await deletePurchaseRequest(token, id);
          setSuccessMessage("Purchase request successfully cancelled.");
          fetchData();
        } catch (err) {
          setError(err.message || "Failed to cancel purchase request.");
        } finally {
          setActionLoading(false);
        }
      }
    });
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPurchaseRequests(token);
      const rArr = res?.data || res?.purchaseRequests || [];
      setRequests(Array.isArray(rArr) ? rArr : []);
    } catch {
      setError("Failed to sync procurement request queue.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAcceptRequest = async (id) => {
    setActionLoading(true);
    try {
      await acceptPurchaseRequest(token, id);
      setSuccessMessage("Procurement request successfully approved.");
      fetchData();
    } catch {
      setError("Failed to approve request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRequest = async (id, reason) => {
    const req = requests.find(r => r._id === id);
    if (!verifyAction("reject_procurement", req?.projectId)) return;
    setActionLoading(true);
    try {
      await rejectPurchaseRequest(token, id, reason);
      setSuccessMessage("Procurement request has been declined.");
      setShowRejectModal(false);
      setRejectReason("");
      fetchData();
    } catch {
      setError("Failed to decline request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCashPayment = async (req) => {
    setActionLoading(true);
    try {
      await processCashPayment(token, req._id);
      setSuccessMessage("Cash payment terms logged. Pending supplier audit.");
      fetchData();
    } catch {
      setError("Failed to mark cash payment.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyCashPayment = async (id) => {
    setActionLoading(true);
    try {
      await verifyCashPayment(token, id);
      setSuccessMessage("Cash receipt successfully reconciled and settled.");
      fetchData();
    } catch {
      setError("Failed to verify cash payment.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayment = (req) => {
    if (!verifyAction("pay", req?.projectId)) return;
    navigate(`/dashboard/checkout/${req._id}`, { state: { request: req } });
  };

  const handleDownloadReceipt = (req) => {
    try {
      generateReceipt(req);
      setSuccessMessage("Reconciled VAT invoice downloaded successfully.");
    } catch {
      setError("Invoice generator failed.");
    }
  };

  // Separation of scopes: Incoming (Supplier role, matching supplierId) vs Outgoing (Contractor role, matching requesterId)
  const isSupplierRole = user?.role === "supplier";

  const filtered = requests.filter(req => {
    const isMatchedRole = isSupplierRole
      ? String(req.supplierId?._id || req.supplierId) === String(user?._id)
      : String(req.requesterId?._id || req.requesterId) === String(user?._id);

    const matchesSearch = searchQuery === "" ||
      req.material?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.projectId?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.supplierId?.name?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStage = filterStage === "All" || req.status === filterStage;

    return isMatchedRole && matchesSearch && matchesStage;
  });

  const totals = requests.reduce((acc, r) => {
    if (isSupplierRole && String(r.supplierId?._id || r.supplierId) !== String(user?._id)) return acc;
    if (!isSupplierRole && String(r.requesterId?._id || r.requesterId) !== String(user?._id)) return acc;

    acc.total += 1;
    if (r.status === "Requested") acc.pending += 1;
    if (r.status === "Accepted") acc.approved += 1;
    if (r.status === "Paid") acc.settled += 1;
    return acc;
  }, { total: 0, pending: 0, approved: 0, settled: 0 });

  if (loading) return <Loading message="Syncing procurement ledger..." />;
  if (!user) return <p className="p-8 text-center text-foreground-muted">Session unauthorized. Please login.</p>;

  return (
    <div className="page-container py-4 space-y-8 animate-fadeIn">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border/60 pb-6">
        <PageHeader
          eyebrow={isSupplierRole ? "Partner Portal" : "Supply Chain & Material Ledger"}
          title={isSupplierRole ? "Order Deliveries" : "Procurement Center"}
          description={isSupplierRole
            ? `Reconciling ${totals.pending} open customer orders · ${totals.total} lifetime transactions`
            : `Tracking procurement across projects · ${totals.pending} pending approvals · ${totals.approved} accepted`
          }
          className="p-0 border-0 shadow-none bg-transparent"
        />
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground/[0.03] text-xs text-foreground-muted border border-border/50">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Gateway synchronized
        </div>
      </div>

      {/* METRICS SECTION (Direct layout, no heavy cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-border/50">
        <div className="space-y-1">
          <p className="text-[10px] text-foreground-muted uppercase tracking-widest font-black flex items-center gap-1.5"><FaClipboardList /> Total Invoices</p>
          <p className="text-3xl font-black text-foreground">{totals.total}</p>
        </div>
        <div className="space-y-1 border-l border-border/50 pl-6">
          <p className="text-[10px] text-foreground-muted uppercase tracking-widest font-black flex items-center gap-1.5"><FaClock /> Pending Action</p>
          <p className="text-3xl font-black text-amber-500">{totals.pending}</p>
        </div>
        <div className="space-y-1 border-l border-border/50 pl-6">
          <p className="text-[10px] text-foreground-muted uppercase tracking-widest font-black flex items-center gap-1.5"><FaExchangeAlt /> Approved Pipeline</p>
          <p className="text-3xl font-black text-blue-500">{totals.approved}</p>
        </div>
        <div className="space-y-1 border-l border-border/50 pl-6">
          <p className="text-[10px] text-foreground-muted uppercase tracking-widest font-black flex items-center gap-1.5"><FaCheckCircle /> Completed & Paid</p>
          <p className="text-3xl font-black text-emerald-500">{totals.settled}</p>
        </div>
      </div>

      {/* ERROR / SUCCESS NOTIFICATIONS */}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {successMessage && <SuccessNotification message={successMessage} onClose={() => setSuccessMessage("")} />}

      {/* CONTROLS BAR */}
      <div className="flex flex-col lg:flex-row justify-between items-stretch gap-4">
        <div className="flex-1">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search request ledger by material, project, or party name..."
            containerClassName="w-full"
          />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {["All", "Requested", "Accepted", "Rejected", "Paid"].map(stage => {
            const count = stage === "All"
              ? filtered.length
              : filtered.filter(r => r.status === stage).length;

            const labelMap = {
              All: "All Logs",
              Requested: "Pending",
              Accepted: "Approved",
              Rejected: "Declined",
              Paid: "Paid"
            };

            return (
              <button
                key={stage}
                onClick={() => setFilterStage(stage)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${filterStage === stage
                    ? "bg-primary text-white border-primary shadow-sm shadow-primary/20"
                    : "bg-card text-foreground-muted border-border hover:bg-foreground/5"
                  }`}
              >
                {labelMap[stage]} <span className={`ml-1 opacity-60 ${filterStage === stage ? "text-white" : ""}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CORE SUPPLY CHAIN PIPELINE (Direct layout, no heavy cards) */}
      <div className="relative py-2 border-b border-border/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xs font-black text-foreground uppercase tracking-widest flex items-center gap-2">
              <FaBoxes className="text-primary" /> Supply Chain Pipeline
            </h3>
            <p className="text-[10px] text-foreground-muted mt-1 uppercase tracking-widest font-bold">Standard Workflow Progression</p>
          </div>
          <span className="text-[10px] text-foreground-muted font-bold">Heuristic Visibility Status</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative z-10">
          {[
            { step: "1", title: "Project Estimation", desc: "Materials catalogued & estimated" },
            { step: "2", title: "Procurement Order", desc: "Contractor sends request to supplier" },
            { step: "3", title: "Supplier Review", desc: "Supplier reviews stock & availability" },
            { step: "4", title: "Payment Settlement", desc: "Khalti gateway or cash clearance" }
          ].map((s, idx) => (
            <div key={idx} className="p-3.5 rounded-xl border border-border/40 bg-foreground/[0.01] flex gap-3 items-start">
              <div className="w-6 h-6 rounded bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-black text-[10px] shrink-0">
                {s.step}
              </div>
              <div>
                <p className="text-xs font-bold text-foreground leading-snug">{s.title}</p>
                <p className="text-[10px] text-foreground-muted leading-relaxed mt-0.5">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* REQUEST QUEUE (Clean direct section, no card wrapper) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div>
            <h2 className="text-sm font-black text-foreground uppercase tracking-widest">Procurement Request Queue</h2>
            <p className="text-xs text-foreground-muted mt-0.5">Showing {filtered.length} matching transactions</p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 space-y-3 bg-foreground/[0.01] border border-border/40 rounded-xl">
            <div className="w-12 h-12 rounded-full bg-foreground/5 flex items-center justify-center mx-auto text-foreground-muted opacity-40">
              <FaClipboardList size={20} />
            </div>
            <p className="text-sm font-semibold text-foreground-muted">No records matching search query</p>
            <p className="text-xs text-foreground-muted/60">Try clearing active stage filters or searching another term.</p>
          </div>
        ) : (
          <Table columns={["Material Detail", "Origin / Destination", "Total Cost", "Workflow Phase", "Action Control"]}>
            {filtered.map(req => {
              const isSupplier = String(req.supplierId?._id || req.supplierId) === String(user?._id);
              const isRequester = String(req.requesterId?._id || req.requesterId) === String(user?._id);

              const stage = STAGE_MAP[req.status] || { label: req.status, class: "bg-card text-foreground-muted border-border", icon: null };
              const payment = PAYMENT_MAP[req.paymentStatus] || { label: req.paymentStatus || "Unpaid", class: "bg-card text-foreground-muted border-border" };

              return (
                <tr key={req._id} className="hover:bg-foreground/[0.01] transition-colors duration-200">

                  {/* Material Detail */}
                  <td className="px-5 py-4.5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center text-foreground-muted shrink-0">
                        <FaBoxes size={16} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground leading-snug">{req.material}</p>
                        <p className="text-[10px] text-foreground-muted uppercase tracking-widest font-black mt-0.5">Qty: {req.quantity || "1 Unit"}</p>
                      </div>
                    </div>
                  </td>

                  {/* Project / Site Location */}
                  <td className="px-5 py-4.5">
                    <p className="text-sm font-semibold text-foreground leading-snug truncate max-w-[200px]">
                      {req.projectId?.title || "Internal Allocation"}
                    </p>
                    <p className="text-xs text-foreground-muted mt-0.5">
                      {isSupplierRole ? `Requester: ${req.requesterId?.name || "Member"}` : `Supplier: ${req.supplierId?.name || "Vendor"}`}
                    </p>
                  </td>

                  {/* Pricing cost */}
                  <td className="px-5 py-4.5">
                    <p className="text-sm font-bold text-primary font-mono">{fmtNPR(req.totalAmount)}</p>
                    <p className="text-[10px] text-foreground-muted uppercase tracking-wider font-bold mt-0.5">
                      Clearance: {req.paymentMethod === "None" ? "TBD" : req.paymentMethod}
                    </p>
                  </td>

                  {/* Stages */}
                  <td className="px-5 py-4.5">
                    <div className="space-y-1.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${stage.class}`}>
                        {stage.icon}
                        {stage.label}
                      </span>
                      {req.status !== "Rejected" && (
                        <div className="block">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border ${payment.class}`}>
                            {payment.label}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4.5">
                    <div className="flex flex-wrap items-center gap-2">

                      {user?.role !== "admin" && (isSupplier || user?.role === "contractor") && req.status === "Requested" && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => triggerAccept(req._id)}
                            loading={actionLoading}
                          >
                            Approve Request
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setSelectedRequest(req._id);
                              setShowRejectModal(true);
                            }}
                            disabled={actionLoading}
                          >
                            Decline
                          </Button>
                        </>
                      )}

                      {user?.role !== "admin" && isRequester && req.status === "Requested" && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleCancelRequest(req._id)}
                          loading={actionLoading}
                        >
                          Cancel Request
                        </Button>
                      )}

                      {user?.role !== "admin" && isRequester && req.status === "Accepted" && req.paymentStatus === "Unpaid" && (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => triggerCashPayment(req)}
                            loading={actionLoading}
                          >
                            Log Cash payment
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handlePayment(req)}
                            disabled={actionLoading}
                            iconRight={<FaExternalLinkAlt size={10} />}
                          >
                            Checkout Online
                          </Button>
                        </>
                      )}

                      {user?.role !== "admin" && (isSupplier || user?.role === "contractor") && req.paymentStatus === "Pending Verification" && (
                        <Button
                          size="sm"
                          onClick={() => triggerVerifyCash(req._id)}
                          loading={actionLoading}
                        >
                          Verify Cash Payment
                        </Button>
                      )}

                      {req.paymentStatus === "Paid" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDownloadReceipt(req)}
                          iconLeft={<FaDownload size={12} />}
                        >
                          VAT Invoice
                        </Button>
                      )}

                      {/* Locked State / No Action required */}
                      {((user?.role === "admin") ||
                        (!isSupplier && !isRequester && user?.role !== "contractor" && req.status === "Requested") ||
                        (!isRequester && req.status === "Accepted" && req.paymentStatus === "Unpaid" && !isSupplier && user?.role !== "contractor") ||
                        (isRequester && req.paymentStatus === "Pending Verification" && user?.role !== "contractor") ||
                        (req.status === "Rejected")) && (
                          <span className="text-xs text-foreground-muted/50 italic flex items-center gap-1.5 select-none">
                            <FaLock size={10} /> Sync Locked
                          </span>
                        )}

                    </div>
                  </td>

                </tr>
              );
            })}
          </Table>
        )}
      </div>

      {/* REJECT CONFIRMATION MODAL */}
      <Modal
        title="Decline Procurement Request"
        open={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        footer={(
          <>
            <Button variant="secondary" onClick={() => setShowRejectModal(false)}>Cancel Action</Button>
            <Button
              variant="danger"
              onClick={() => handleRejectRequest(selectedRequest, rejectReason)}
              disabled={!rejectReason.trim() || actionLoading}
              loading={actionLoading}
            >
              Decline Permanently
            </Button>
          </>
        )}
      >
        <div className="space-y-4">
          <p className="text-xs text-foreground-muted uppercase tracking-widest font-black leading-snug">Usability Heuristic: Clear feedback & Help preventing errors</p>
          <Input
            as="textarea"
            label="Provide reason for declining"
            hint="Describe stock limits, pricing shifts, or scheduling blocks so the requester is clear."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Quantity requested exceeds present stock warehouse storage limits."
            className="min-h-28"
          />
        </div>
      </Modal>

      {/* ACTION SAFETY CONFIRMATION DIALOG */}
      <Modal
        title={confirmDialog?.title || "Are you sure?"}
        open={!!confirmDialog}
        onClose={() => setConfirmDialog(null)}
        footer={(
          <>
            <Button variant="secondary" onClick={() => setConfirmDialog(null)}>Cancel</Button>
            <Button
              variant={confirmDialog?.variant || "primary"}
              onClick={async () => {
                const action = confirmDialog.onConfirm;
                setConfirmDialog(null);
                await action();
              }}
              loading={actionLoading}
            >
              Confirm
            </Button>
          </>
        )}
      >
        <p className="text-sm text-foreground-muted leading-relaxed">
          {confirmDialog?.message}
        </p>
      </Modal>

    </div>
  );
};

export default PurchaseRequests;
