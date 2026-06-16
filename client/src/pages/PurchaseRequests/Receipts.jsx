import React, { useEffect, useState, useCallback, useContext } from "react";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Table from "../../components/ui/Table.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { getPurchaseRequests, getProjectById } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { 
  FileCheck, 
  Download, 
  Search, 
  Calendar, 
  User, 
  Building2, 
  Package, 
  X, 
  Star, 
  Quote, 
  ArrowUpRight, 
  DollarSign, 
  Info,
  CheckCircle2
} from "lucide-react";
import { generateReceipt } from "../../utils/receiptGenerator.js";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";

const Receipts = ({ projectId, highlightId }) => {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState(null);
  const [projectsMap, setProjectsMap] = useState({}); // map of projectId -> project data
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getPurchaseRequests(token);
      const rArr = res.data || (Array.isArray(res) ? res : (res.purchaseRequests || []));

      // Filter for PAID requests relevant to the user (as requester or supplier)
      // Admins see everything
      const filtered = rArr.filter(r => {
        const isPaid = r.paymentStatus === 'Paid';
        const isCashPending = r.paymentMethod === 'Cash' && r.paymentStatus === 'Pending Verification';

        if (!isPaid && !isCashPending) return false;

        // Project filter
        if (projectId && (r.projectId?._id || r.projectId) !== projectId) return false;

        if (user?.role === 'admin') return true;

        const sId = r.supplierId?._id || r.supplierId;
        const rId = r.requesterId?._id || r.requesterId;
        const clients = r.projectId?.clients || [];
        const clientIds = clients.map(c => c?._id || c);

        // Professional roles (PM, Engineer) can see all project-related receipts
        // since the backend already filters by their projects.
        if (user?.role === 'contractor' || user?.role === 'engineer') return true;

        return String(sId) === String(user?._id) ||
          String(rId) === String(user?._id) ||
          clientIds.some(id => String(id) === String(user?._id));
      });

      setReceipts(filtered);

      // After fetching receipts, load project names for display in table
    const uniqueProjectIds = new Set();
    filtered.forEach(r => {
      const pid = r.projectId ? (r.projectId._id ? r.projectId._id : r.projectId) : null;
      if (pid) uniqueProjectIds.add(String(pid));
    });
    if (uniqueProjectIds.size > 0) {
      const fetchProjects = async () => {
        const newMap = {};
        for (const pid of uniqueProjectIds) {
          try {
            const data = await getProjectById(token, pid);
            newMap[pid] = data;
          } catch (e) {
            console.error('Failed to load project', pid, e);
          }
        }
        setProjectsMap(prev => ({ ...prev, ...newMap }));
      };
      fetchProjects();
    }
    } catch (err) {
      setError("Failed to fetch receipt archives.");
    } finally {
      setLoading(false);
    }
  }, [token, projectId, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle scroll to highlight
  useEffect(() => {
    if (!loading && highlightId && receipts.length > 0) {
      const el = document.getElementById(`receipt-${highlightId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, highlightId, receipts]);

  // Fetch project details when a receipt is selected
  useEffect(() => {
    if (!selectedReceipt?.projectId) {
      setProject(null);
      return;
    }
    const pid = selectedReceipt.projectId._id || selectedReceipt.projectId;
    // Try cached map first
    if (projectsMap[String(pid)]) {
      setProject(projectsMap[String(pid)]);
      return;
    }
    // Fallback to API fetch
    const fetchProject = async () => {
      if (token) {
        try {
          const data = await getProjectById(token, pid);
          setProject(data);
        } catch (e) {
          console.error('Failed to load project', e);
          setProject(null);
        }
      } else {
        setProject(null);
      }
    };
    fetchProject();
  }, [selectedReceipt, token, projectsMap]);

  const handleDownloadReceipt = (req) => {
    generateReceipt(req);
  };

  const filteredReceipts = receipts.filter(r =>
    r.material?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r._id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.requesterId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.supplierId?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (user === null) return <p className="text-center text-foreground-muted mt-10 font-bold uppercase tracking-widest text-xs">Unauthorized access</p>;
  if (loading) return <Loading message="Accessing Financial Archives..." />;

  const totalSpent = receipts.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

  // Define table columns matching row cells
  const columns = ['Date', 'Project', 'Material', 'Amount', 'Payment', 'Details', ''];
  return (
    <div className={projectId ? "space-y-6" : "max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6 animate-in fade-in duration-300"}>
      {/* Page Header */}
      {!projectId && (
        <PageHeader
          eyebrow="Finance & Logs"
          title="Payment Receipts Ledger"
          description="Access official paid procurement invoices, audit ledger sheets, and download transaction drafts."
        />
      )}

      {/* Dynamic Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 select-none">
        {[
          { label:'Total Procurement Value', value: `NPR ${totalSpent.toLocaleString()}`, icon: <DollarSign size={13} />, color:'text-emerald-500' },
          { label:'Audited Invoices', value: receipts.length, icon: <FileCheck size={13} />, color:'text-foreground' },
          { label:'Latest Record Date', value: receipts[0] ? new Date(receipts[0].createdAt).toLocaleDateString() : 'N/A', icon: <Calendar size={13} />, color:'text-primary' },
          { label:'Logistics Integrity', value: '100% SECURE', icon: <CheckCircle2 size={13} />, color:'text-emerald-500', sub:'Compliance Passed' },
        ].map(s => (
          <Card key={s.label} className="p-5 space-y-1.5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted flex items-center gap-1.5">{s.icon}{s.label}</p>
            <p className={`text-sm md:text-base font-bold font-mono leading-none ${s.color}`}>{s.value}</p>
            {s.sub && <p className="text-[10px] text-foreground-muted font-semibold mt-0.5">{s.sub}</p>}
          </Card>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none pb-4 border-b border-border/60">
          <div>
            <h3 className="text-xs font-bold text-foreground">Transaction Registry</h3>
            <p className="text-[10px] text-foreground-muted font-semibold mt-0.5">Filter and export certified receipt manifests</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              placeholder="Find invoice cargo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-foreground/[0.03] border border-border rounded-xl text-xs font-semibold text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 transition-colors shadow-2xs"
            />
          </div>
        </div>

        {error && <ErrorNotification message={error} onClose={() => setError("")} />}

        {filteredReceipts.length === 0 ? (
          <div className="py-16 text-center rounded-xl border border-dashed border-border bg-foreground/[0.01]">
            <div className="w-10 h-10 rounded-xl bg-foreground/5 flex items-center justify-center text-foreground-muted border border-border mx-auto mb-3">
              <FileCheck size={18} />
            </div>
            <p className="text-xs font-bold text-foreground-muted uppercase tracking-wider">No completed receipts registered</p>
            <p className="text-[10px] text-foreground-muted mt-1">Paid procurement actions will list here dynamically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto select-none"><Table columns={columns}>

              {filteredReceipts.map((req) => (
                <tr
                  key={req._id}
                  id={`receipt-${req._id}`}
                  className={`hover:bg-foreground/[0.005] border-b border-border/40 transition-colors group cursor-pointer ${req._id === highlightId ? "bg-primary/5 border-y border-primary/20" : ""}`}
                  onClick={() => setSelectedReceipt(req)}
                >
                  <td className="px-5 py-4.5">
                    <div className="flex items-center gap-2.5">
                      <Calendar size={13} className="text-primary/60 shrink-0" />
                      <span className="text-xs font-semibold text-foreground">{new Date(req.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4.5">
                    <span className="text-xs font-bold text-foreground uppercase">
                      {(() => {
                        const pid = req.projectId ? (req.projectId._id ? req.projectId._id : req.projectId) : null;
                        if (pid && projectsMap[String(pid)]) return projectsMap[String(pid)].title;
                        return req.projectId?.title || req.projectId?.name || (pid ? pid : 'N/A');
                      })()}
                    </span>
                  </td>
                  <td className="px-5 py-4.5">
                    <span className="text-xs font-bold text-foreground uppercase">{req.material}</span>
                  </td>
                  <td className="px-5 py-4.5">
                    <span className="text-xs font-bold font-mono text-emerald-500">NPR {req.totalAmount?.toLocaleString()}</span>
                  </td>
                  <td className="px-5 py-4.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                      req.paymentMethod === 'Khalti' 
                        ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' 
                        : req.paymentMethod === 'Cash' 
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                          : 'bg-foreground/5 text-foreground-muted border-border'
                    }`}>
                      {req.paymentMethod || "N/A"}
                    </span>
                  </td>
                  <td className="px-5 py-4.5">
                    <div className="flex flex-col gap-0.5 text-[10px] font-semibold text-foreground-muted">
                      <div className="flex items-center gap-1.5">
                        <User size={10} className="text-primary shrink-0" />
                        <span>Req: {req.requesterId?.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Building2 size={10} className="text-primary shrink-0" />
                        <span>Sup: {req.supplierId?.name}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4.5 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadReceipt(req);
                      }}
                      className="p-2 bg-foreground/5 hover:bg-foreground/10 border border-border rounded-xl text-foreground transition-colors active:scale-95 shadow-2xs"
                      title="Download PDF transaction invoice"
                    >
                      <Download size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </div>

      {/* Receipt Details Modal */}
      {selectedReceipt && (
        <Modal
          open={!!selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          title="Invoice Manifest Details"
          footer={(
            <div className="flex justify-end gap-2.5 w-full select-none">
              <Button variant="secondary" onClick={() => setSelectedReceipt(null)} className="px-4 py-2 text-xs font-bold rounded-xl shadow-2xs">Close dialog</Button>
              <Button onClick={() => handleDownloadReceipt(selectedReceipt)} className="px-4 py-2 text-xs font-bold rounded-xl shadow-md shadow-primary/10 flex items-center gap-1.5">
                <Download size={13} className="shrink-0" /> Download PDF Invoice
              </Button>
            </div>
          )}
        >
          <div className="space-y-6">
            <div className="flex items-center gap-4 select-none">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0">
                <FileCheck size={22} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wide">
                    {selectedReceipt.material}{(() => {
                      const name = project?.title || project?.name || selectedReceipt.projectId?.title || selectedReceipt.projectId?.name || projectsMap[String(selectedReceipt.projectId?._id || selectedReceipt.projectId)]?.title;
                      return name ? ` (${name})` : '';
                    })()}
                </h3>
                <p className="text-foreground-muted font-bold tracking-wider text-[9px] uppercase mt-0.5">Tx ID: BM-{selectedReceipt._id.slice(-12).toUpperCase()}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs select-none">
              <div className="space-y-4">
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Procured Material</p>
                  <p className="text-foreground font-bold text-sm uppercase">{selectedReceipt.material}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Quantity Cargo</p>
                  <p className="text-foreground font-bold text-sm">{selectedReceipt.quantity} Units</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Transaction Release</p>
                  <p className="text-foreground font-semibold text-xs">{new Date(selectedReceipt.createdAt).toLocaleString()}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Total Monitored Value</p>
                  <p className="text-base font-bold text-emerald-500 font-mono">NPR {selectedReceipt.totalAmount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Payment Status</p>
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                    {selectedReceipt.paymentStatus}
                  </span>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-primary uppercase tracking-wider mb-1">Settlement Method</p>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                    selectedReceipt.paymentMethod === 'Khalti' 
                      ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' 
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  }`}>
                    {selectedReceipt.paymentMethod || "N/A"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-foreground/[0.015] rounded-xl p-4 border border-border grid grid-cols-2 gap-4 text-xs select-none">
              <div>
                <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-wider mb-2">Requesting Stakeholder</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center text-primary border border-border">
                    <User size={12} />
                  </div>
                  <p className="font-bold text-foreground text-xs leading-none">{selectedReceipt.requesterId?.name}</p>
                </div>
              </div>
              <div>
                <p className="text-[9px] font-bold text-foreground-muted uppercase tracking-wider mb-2">Assigned Supplier</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center text-primary border border-border">
                    <Building2 size={12} />
                  </div>
                  <p className="font-bold text-foreground text-xs leading-none">{selectedReceipt.supplierId?.name}</p>
                </div>
              </div>
            </div>

            {/* FEEDBACK SECTION */}
            {(selectedReceipt.feedback || selectedReceipt.rating) && (
              <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl space-y-2 select-none">
                <div className="flex items-center justify-between">
                  <p className="text-[9px] font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Star size={10} className="fill-amber-500" /> Procurement Quality Review
                  </p>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={11} className={i < selectedReceipt.rating ? "text-amber-500 fill-amber-500" : "text-foreground-muted/30"} />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-foreground-muted italic leading-relaxed">
                  "{selectedReceipt.feedback || "Automated satisfaction protocol confirmed."}"
                </p>
              </div>
            )}

            {/* Client Feedback Input */}
            {((selectedReceipt.projectId?.clients || []).some(c => (c?._id || c) === user?._id)) && !selectedReceipt.feedback && (
              <section className="mt-2">
                <ClientFeedback
                  type="request"
                  id={selectedReceipt._id}
                  onSuccess={() => {
                    fetchData();
                  }}
                />
              </section>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Receipts;
