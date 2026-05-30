import React, { useEffect, useState, useContext, useMemo } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  getPurchaseRequests,
  acceptPurchaseRequest,
  rejectPurchaseRequest,
  processCashPayment,
  verifyCashPayment
} from "../../services/dashboardService.js";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Skeleton from "../../components/ui/Skeleton";
import { Box, CheckCircle, XCircle, Download, Inbox, Send, LayoutGrid, List, Lock } from "lucide-react";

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

export default function MyOrders() {
  const { user, viewMode } = useContext(AuthContext);
  const token = localStorage.getItem("token");
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [orderTab, setOrderTab] = useState("incoming"); // supplier view defaults to incoming
  const [viewStyle, setViewStyle] = useState("table");
  const [denyModalOpen, setDenyModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => { fetchRequests(); }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await getPurchaseRequests(token);
      const all = res.data || (Array.isArray(res) ? res : (res.purchaseRequests || []));
      setRequests(Array.isArray(all) ? all : []);
    } catch (err) {
      addToast(err.message || "Failed to load orders", "error");
    } finally { setLoading(false); }
  };

  const handleUpdateStatus = async (id, update) => {
    if (user?.role === 'supplier' && viewMode !== 'supplier') {
      addToast('Switch to Supplier mode to perform this action', 'error');
      return;
    }
    try {
      if (update === "Approved") await acceptPurchaseRequest(token, id);
      else if (update === "Rejected") await rejectPurchaseRequest(token, id);
      else {
        // fallback: call reject/accept depending on payload
      }
      addToast("Order updated", "success");
      fetchRequests();
    } catch (err) { addToast(err.message || "Action failed", "error"); }
  };

  const handleVerifyCash = async (reqId) => {
    if (!window.confirm("Are you sure you want to verify receipt of this cash payment?")) return;
    try {
      await verifyCashPayment(token, reqId);
      addToast("Cash payment verified", "success");
      fetchRequests();
    } catch (err) { addToast(err.message || "Verify failed", "error"); }
  };

  const handleLogCash = async (req) => {
    if (!window.confirm("Log cash payment for this order?")) return;
    try {
      await processCashPayment(token, req._id);
      addToast("Cash payment logged", "success");
      fetchRequests();
    } catch (err) { addToast(err.message || "Logging failed", "error"); }
  };

  const displayRequests = useMemo(() => {
    return requests.filter(r => {
      if (user?.role === 'admin') return true;
      const sId = r.supplierId?._id || r.supplierId;
      const rId = r.requesterId?._id || r.requesterId;
      if (orderTab === 'incoming') return String(sId) === String(user?._id);
      if (String(rId) === String(user?._id)) return true;
      if (user?.role === 'contractor' || user?.role === 'engineer') return true;
      return false;
    });
  }, [requests, orderTab, user?._id, user?.role]);

  const orderSummary = useMemo(() => {
    const total = displayRequests.length;
    const awaitingApproval = displayRequests.filter(req => isPendingStatus(req.status)).length;
    const paymentPending = displayRequests.filter(req => isPaymentPendingStatus(req.status)).length;
    const readyToPay = displayRequests.filter(req => ! (orderTab === 'incoming') && String(req.requesterId?._id || req.requesterId) === String(user?._id) && canPayNow(req.status, req.paymentStatus)).length;
    return { total, awaitingApproval, paymentPending, readyToPay };
  }, [displayRequests, orderTab, user?._id]);

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized</p>;

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">My Orders</h1>
            <p className="text-sm text-foreground-muted">Manage incoming orders and payment verifications</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="tab-bar bg-background/50 border border-border/30">
              <button onClick={() => setOrderTab('incoming')} className={`tab-item ${orderTab === 'incoming' ? 'active' : ''}`}>Incoming</button>
              <button onClick={() => setOrderTab('outgoing')} className={`tab-item ${orderTab === 'outgoing' ? 'active' : ''}`}>Outgoing</button>
            </div>
            <div className="view-toggle border border-border/30 bg-background/50 rounded-xl p-1">
              <button onClick={() => setViewStyle('card')} className={`p-2 rounded-lg ${viewStyle === 'card' ? 'bg-primary text-white' : 'text-foreground-muted'}`}><LayoutGrid size={16} /></button>
              <button onClick={() => setViewStyle('table')} className={`p-2 rounded-lg ${viewStyle === 'table' ? 'bg-primary text-white' : 'text-foreground-muted'}`}><List size={16} /></button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4"> <p className="text-xs text-foreground-muted uppercase">Orders</p> <p className="text-2xl font-black">{orderSummary.total}</p> </div>
          <div className="card p-4"> <p className="text-xs text-foreground-muted uppercase">Waiting Approval</p> <p className="text-2xl font-black text-amber-500">{orderSummary.awaitingApproval}</p> </div>
          <div className="card p-4"> <p className="text-xs text-foreground-muted uppercase">Payment Requests</p> <p className="text-2xl font-black text-indigo-500">{orderSummary.paymentPending}</p> </div>
          <div className="card p-4"> <p className="text-xs text-foreground-muted uppercase">Ready to Pay</p> <p className="text-2xl font-black text-emerald-500">{orderSummary.readyToPay}</p> </div>
        </div>

        {loading ? (
          <div className="space-y-3"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-56" /></div>
        ) : displayRequests.length === 0 ? (
          <div className="card p-8 text-center">
            <Inbox className="w-12 h-12 mx-auto text-foreground-muted/40" />
            <p className="text-lg font-bold mt-4">No orders found</p>
            <p className="text-sm text-foreground-muted mt-2">Your order pipeline is empty.</p>
          </div>
        ) : viewStyle === 'card' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayRequests.map(req => (
              <RequestCard key={req._id} req={req} isSupplierView={orderTab === 'incoming'} onStatusUpdate={handleUpdateStatus} onVerifyCash={handleVerifyCash} onLogCash={handleLogCash} onDownload={() => {}} formatCurrency={(v)=>`NPR ${v||0}`} user={user} viewMode={viewMode} />
            ))}
          </div>
        ) : (
          <RequestTable requests={displayRequests} isSupplierView={orderTab === 'incoming'} onStatusUpdate={handleUpdateStatus} onVerifyCash={handleVerifyCash} onLogCash={handleLogCash} onDownload={() => {}} formatCurrency={(v)=>`NPR ${v||0}`} user={user} viewMode={viewMode} />
        )}
      </div>

      <Modal title="Deny Order" open={denyModalOpen} onClose={() => setDenyModalOpen(false)} footer={(
        <>
          <Button onClick={() => setDenyModalOpen(false)} className="btn-ghost">Cancel</Button>
          <Button onClick={async ()=>{ if (!selected) return; await handleUpdateStatus(selected._id, 'Rejected'); setDenyModalOpen(false); }} className="btn-primary">Deny</Button>
        </>
      )}>
        <div className="space-y-3">
          <p>Reason (optional)</p>
          <textarea value={selected?.denyReason || ""} onChange={()=>{}} className="w-full p-3 rounded-lg border" rows={4} />
        </div>
      </Modal>
    </div>
  );
}

const RequestTable = ({ requests, isSupplierView, onStatusUpdate, onVerifyCash, onLogCash, onDownload, formatCurrency, user, viewMode }) => {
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
    <Table columns={["Material", "Project", isSupplierView ? "Requester" : "Supplier", "Qty", "Total", "Status", "Actions"]}>
      {requests.map(req => {
        const isRequester = String(req.requesterId?._id || req.requesterId) === String(user?._id);
        const paymentStatus = normalizePaymentStatus(req.paymentStatus);
        return (
          <tr key={req._id} className="hover:bg-foreground/5">
            <td className="px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><Box className="w-4 h-4 text-primary" /></div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{req.material || "Bulk Order"}</p>
                  <p className="text-[10px] text-foreground-muted font-mono">{new Date(req.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </td>
            <td className="px-5 py-4 text-sm text-foreground-muted">{req.projectId?.title || "Internal"}</td>
            <td className="px-5 py-4 text-sm text-foreground-muted italic">{isSupplierView ? (req.requesterId?.name || "Unverified") : (req.supplierId?.name || "Partner")}</td>
            <td className="px-5 py-4 text-sm font-bold text-foreground">{req.quantity || "N/A"}</td>
            <td className="px-5 py-4 text-sm font-bold text-primary">{formatCurrency(req.totalAmount)}</td>
            <td className="px-5 py-4">
              <div className="flex flex-col gap-1 items-start">
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${statusColor(req.status)}`}>{req.status || "Pending"}</span>
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border ${isPaidPaymentStatus(req.paymentStatus) ? 'text-emerald-500 border-emerald-500/20' : 'text-slate-400 border-border'}`}>{req.paymentStatus || "Unpaid"}</span>
              </div>
            </td>
            <td className="px-5 py-4 text-right">
              <div className="flex justify-end gap-2 items-center">
                {(() => {
                  const actions = [];
                  // supplier accept/decline
                  if (isSupplierView && isPendingStatus(req.status) && viewMode === 'supplier') {
                    actions.push(<button key="approve" type="button" onClick={() => onStatusUpdate(req._id, 'Approved')} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500" title="Approve"><CheckCircle size={14} /></button>);
                    actions.push(<button key="decline" type="button" onClick={() => onStatusUpdate(req._id, 'Rejected')} className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500" title="Decline"><XCircle size={14} /></button>);
                  }

                  // supplier verify cash
                  if (isSupplierView && isPendingVerificationPaymentStatus(paymentStatus) && viewMode === 'supplier') {
                    actions.push(<button key="verify-cash" type="button" onClick={() => onVerifyCash(req._id)} className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white">Verify Cash</button>);
                  }

                  if (isPaidPaymentStatus(paymentStatus) || isPaidStatus(req.status)) {
                    actions.push(<button key="receipt" type="button" onClick={() => onDownload(req)} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500"><Download size={14} /></button>);
                  }

                  if (actions.length === 0) return (<span className="text-[10px] text-foreground-muted/50 italic flex items-center gap-1 select-none"><Lock size={10} /> No actions</span>);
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

const RequestCard = ({ req, isSupplierView, onStatusUpdate, onVerifyCash, onLogCash, onDownload, formatCurrency, user, viewMode }) => {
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
    <div className="bg-card/40 rounded-2xl border border-border p-6 flex flex-col h-full">
      <div className="flex justify-between items-start mb-6">
        <div className="w-12 h-12 rounded-xl bg-foreground/5 flex items-center justify-center text-primary border border-border"><Box size={20} /></div>
        <div className="flex flex-col items-end gap-2">
          <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${statusColor(req.status)} border`}>{req.status || "Pending"}</span>
          <span className="text-[8px] font-bold text-foreground-muted">{new Date(req.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="flex-1">
        <h3 className="text-xl font-black text-foreground mb-1 truncate uppercase">{req.material || "Bulk Material"}</h3>
        <p className="text-[10px] text-foreground-muted font-bold flex items-center gap-1 uppercase tracking-widest">{req.projectId?.title || 'Internal Request'}</p>
        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-border/50">
          <div>
            <p className="text-[8px] font-black text-foreground-muted uppercase">Quantity</p>
            <p className="text-base font-black text-foreground">{req.quantity || 'Negotiable'}</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] font-black text-foreground-muted uppercase">Total Value</p>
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
            <button onClick={() => onStatusUpdate(req._id, 'Approved')} className="flex-1 py-2 rounded-xl bg-emerald-500 text-white">Accept</button>
            <button onClick={() => onStatusUpdate(req._id, 'Rejected')} className="flex-1 py-2 rounded-xl bg-rose-500/10 text-rose-500">Reject</button>
          </div>
        )}

        {isSupplierView && isPendingVerificationPaymentStatus(req.paymentStatus) && (
          <button onClick={() => onVerifyCash(req._id)} className="w-full py-2.5 rounded-xl bg-emerald-500 text-white">Verify Cash Payment</button>
        )}

        {(isPaidPaymentStatus(req.paymentStatus) || isPaidStatus(req.status)) && (
          <button onClick={() => onDownload(req)} className="w-full py-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">Download Receipt</button>
        )}
      </div>
    </div>
  );
};
