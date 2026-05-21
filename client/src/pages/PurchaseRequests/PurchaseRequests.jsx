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
  deletePurchaseRequest,
  createPaymentRequest,
  approvePaymentRequest,
  rejectPaymentRequest
} from "../../services/dashboardService.js";
import { generateReceipt } from "../../utils/receiptGenerator.js";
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
    label: "Pending PR Approval",
    class: "bg-amber-500/10 text-amber-500 border-amber-500/25",
    icon: <FaClock className="animate-pulse" size={12} />
  },
  PENDING: {
    label: "Pending PR Approval",
    class: "bg-amber-500/10 text-amber-500 border-amber-500/25",
    icon: <FaClock className="animate-pulse" size={12} />
  },
  Accepted: {
    label: "PR Approved",
    class: "bg-blue-500/10 text-blue-500 border-blue-500/25",
    icon: <ShieldCheck size={12} />
  },
  APPROVED: {
    label: "PR Approved",
    class: "bg-blue-500/10 text-blue-500 border-blue-500/25",
    icon: <ShieldCheck size={12} />
  },
  Rejected: {
    label: "PR Declined",
    class: "bg-rose-500/10 text-rose-500 border-rose-500/25",
    icon: <FaTimesCircle size={12} />
  },
  REJECTED: {
    label: "PR Declined",
    class: "bg-rose-500/10 text-rose-500 border-rose-500/25",
    icon: <FaTimesCircle size={12} />
  },
  PAYMENT_PENDING: {
    label: "Payment Request Sent",
    class: "bg-amber-500/10 text-amber-500 border-amber-500/25",
    icon: <FaClock className="animate-pulse" size={12} />
  },
  PAYMENT_APPROVED: {
    label: "Payment Request Approved",
    class: "bg-indigo-500/10 text-indigo-500 border-indigo-500/25",
    icon: <ShieldCheck size={12} />
  },
  PAYMENT_REJECTED: {
    label: "Payment Request Rejected",
    class: "bg-rose-500/10 text-rose-500 border-rose-500/25",
    icon: <FaTimesCircle size={12} />
  },
  Paid: {
    label: "Settled & Dispatched",
    class: "bg-emerald-500/10 text-emerald-500 border-emerald-500/25",
    icon: <FaCheckCircle size={12} />
  },
  PAID: {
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

  // Payment Requests State and handlers
  const [viewingPR, setViewingPR] = useState(null);
  const [payingRequest, setPayingRequest] = useState(null);

  const handleCreatePaymentRequest = async (requestId) => {
    setActionLoading(true);
    try {
      await createPaymentRequest(token, requestId);
      setSuccessMessage("Payment Request created and sent for approval.");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchData();
    } catch (e) {
      setError(e.message || "Failed to create payment request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprovePaymentRequest = async (requestId) => {
    setActionLoading(true);
    try {
      await approvePaymentRequest(token, requestId);
      setSuccessMessage("Payment Request approved successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchData();
    } catch (e) {
      setError(e.message || "Failed to approve payment request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPaymentRequest = async (requestId, reason) => {
    setActionLoading(true);
    try {
      await rejectPaymentRequest(token, requestId, reason);
      setSuccessMessage("Payment Request declined.");
      setTimeout(() => setSuccessMessage(""), 3000);
      fetchData();
    } catch (e) {
      setError(e.message || "Failed to decline payment request");
    } finally {
      setActionLoading(false);
    }
  };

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

                      {user?.role !== "admin" && isSupplier && (req.status === "Requested" || req.status === "PENDING") && (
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

                      {user?.role !== "admin" && isRequester && (req.status === "Requested" || req.status === "PENDING") && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleCancelRequest(req._id)}
                          loading={actionLoading}
                        >
                          Cancel Request
                        </Button>
                      )}

                      {(() => {
                        const actions = [];

                        // 1. Create Payment Request (visible to Contractor/User if status APPROVED/Accepted and paymentStatus is Unpaid)
                        const isPRApproved = req.status === "APPROVED" || req.status === "Accepted";
                        if (user?.role !== "admin" && isRequester && isPRApproved && req.paymentStatus === "Unpaid") {
                          actions.push(
                            <Button
                              key="create-payment-req"
                              size="sm"
                              onClick={() => handleCreatePaymentRequest(req._id)}
                              loading={actionLoading}
                            >
                              Create Payment Request
                            </Button>
                          );
                        }

                        // 2. View Payment Request (visible to Contractor/User, Admin and Supplier if status is PAYMENT_PENDING)
                        if (req.status === "PAYMENT_PENDING") {
                          actions.push(
                            <Button
                              key="view-payment-req"
                              size="sm"
                              variant="secondary"
                              onClick={() => setViewingPR(req)}
                            >
                              View Payment Request
                            </Button>
                          );
                        }

                        // 3. Pay Now (visible to Contractor/User if status is PAYMENT_APPROVED or legacy Accepted and paymentStatus is Unpaid)
                        const canPay = (req.status === "PAYMENT_APPROVED" || req.status === "Accepted") && req.paymentStatus === "Unpaid";
                        if (user?.role !== "admin" && isRequester && canPay) {
                          actions.push(
                            <Button
                              key="pay-now"
                              size="sm"
                              onClick={() => setPayingRequest(req)}
                              loading={actionLoading}
                            >
                              Pay Now
                            </Button>
                          );
                        }

                        // 4. Supplier verification of Cash
                        if (user?.role !== "admin" && isSupplier && req.paymentStatus === "Pending Verification") {
                          actions.push(
                            <Button
                              key="verify-cash"
                              size="sm"
                              onClick={() => triggerVerifyCash(req._id)}
                              loading={actionLoading}
                            >
                              Verify Cash Payment
                            </Button>
                          );
                        }

                        // 5. VAT Invoice / Receipt
                        if (req.paymentStatus === "Paid" || req.status === "Paid" || req.status === "PAID") {
                          actions.push(
                            <Button
                              key="invoice"
                              size="sm"
                              variant="secondary"
                              onClick={() => handleDownloadReceipt(req)}
                              iconLeft={<FaDownload size={12} />}
                            >
                              VAT Invoice
                            </Button>
                          );
                        }

                        // Show lock icon if no active buttons are rendered for the current role
                        if (actions.length === 0) {
                          return (
                            <span className="text-xs text-foreground-muted/50 italic flex items-center gap-1.5 select-none" key="locked">
                              <FaLock size={10} /> Sync Locked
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

      {/* VIEW PAYMENT REQUEST MODAL */}
      <Modal
        title="Payment Request Details"
        open={!!viewingPR}
        onClose={() => setViewingPR(null)}
        footer={(
          <div className="flex justify-end gap-2 w-full">
            <Button variant="secondary" onClick={() => setViewingPR(null)}>Close</Button>
            {((user?.role === "supplier" || user?.role === "admin") && viewingPR?.status === "PAYMENT_PENDING") && (
              <>
                <Button
                  variant="danger"
                  onClick={() => {
                    handleRejectPaymentRequest(viewingPR._id, "Declined by Supplier");
                    setViewingPR(null);
                  }}
                  loading={actionLoading}
                >
                  Reject Payment
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    handleApprovePaymentRequest(viewingPR._id);
                    setViewingPR(null);
                  }}
                  loading={actionLoading}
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
            <div className="space-y-4">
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
                  <span className="font-bold text-primary font-mono">{fmtNPR(req.totalAmount)}</span>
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
          <Button variant="secondary" onClick={() => setPayingRequest(null)}>Cancel</Button>
        )}
      >
        {payingRequest && (
          <div className="space-y-5">
            <p className="text-xs text-foreground-muted uppercase tracking-widest font-black leading-snug">Choose Settlement Option</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => {
                  const req = payingRequest;
                  setPayingRequest(null);
                  triggerCashPayment(req);
                }}
                className="flex flex-col items-center justify-center p-5 rounded-2xl border border-border/60 bg-foreground/[0.02] hover:bg-primary/5 hover:border-primary/40 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <FaMoneyBillWave size={22} />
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
                  <FaExternalLinkAlt size={20} />
                </div>
                <span className="text-sm font-bold text-foreground">Khalti Gateway</span>
                <span className="text-[10px] text-foreground-muted mt-1 text-center font-medium leading-normal">Settle invoice instantly online via Khalti payment portal.</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};

export default PurchaseRequests;
