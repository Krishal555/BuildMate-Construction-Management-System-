import React, { useEffect, useState, useContext, useCallback, useRef } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getReports } from "../../services/reportsService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  ClipboardList, Receipt, FileText, BarChart2, Download,
  X, Search, ChevronUp, ChevronDown, FileSearch, Star
} from "lucide-react";
import { FaStar, FaQuoteLeft } from "react-icons/fa";
import { generateReportPdf } from "../../utils/reportGenerator.js";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";

/* ─── helpers ─── */
const fmt = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—";
const fmtNPR = (n) => `NPR ${(n || 0).toLocaleString()}`;

const STATUS_PILL = {
  Paid:      "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Pending:   "bg-amber-500/10 text-amber-500 border-amber-500/20",
  Approved:  "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Rejected:  "bg-rose-500/10 text-rose-500 border-rose-500/20",
  Active:    "bg-blue-500/10 text-blue-500 border-blue-500/20",
  Completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
};
const pill = (s = "Pending") =>
  <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg border ${STATUS_PILL[s] || STATUS_PILL.Pending}`}>{s}</span>;

/* ─── empty state ─── */
const EmptyState = ({ icon: Icon, title, sub }) => (
  <div className="empty-state">
    <div className="empty-state-icon"><Icon size={26} /></div>
    <div>
      <p className="font-semibold text-foreground text-sm">{title}</p>
      <p className="text-xs text-foreground-muted mt-0.5">{sub}</p>
    </div>
  </div>
);

/* ─── sortable table hook ─── */
const useSortable = (data, defaultKey) => {
  const [sortKey, setSortKey]   = useState(defaultKey);
  const [sortDir, setSortDir]   = useState("desc");
  const toggle = (key) => {
    if (key === sortKey) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };
  const sorted = [...data].sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey];
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;
    return sortDir === "asc" ? cmp : -cmp;
  });
  const SortIcon = ({ k }) => sortKey !== k
    ? <ChevronUp size={12} className="opacity-25" />
    : sortDir === "asc"
    ? <ChevronUp size={12} className="text-primary" />
    : <ChevronDown size={12} className="text-primary" />;
  return { sorted, sortKey, sortDir, toggle, SortIcon };
};

/* ══════════════════════════════
   SITE REPORTS — card grid style (one card per log)
══════════════════════════════ */
const SiteReportsTab = ({ data, onOpen }) => {
  const [q, setQ] = useState("");
  const filtered = data.filter(r =>
    !q ||
    r.project?.title?.toLowerCase().includes(q.toLowerCase()) ||
    r.notes?.toLowerCase().includes(q.toLowerCase())
  );

  if (data.length === 0)
    return <EmptyState icon={ClipboardList} title="No site reports yet" sub="Daily progress logs will appear here once engineers submit them." />;

  return (
    <div className="space-y-4">
      <div className="search-wrapper" style={{ maxWidth: 360 }}>
        <Search size={13} className="search-icon" />
        <input value={q} onChange={e => setQ(e.target.value)}
          placeholder="Search reports…" className="text-sm"
          style={{ paddingLeft: "2.25rem", paddingTop: "0.55rem", paddingBottom: "0.55rem" }} />
      </div>

      {filtered.length === 0
        ? <EmptyState icon={FileSearch} title="No results" sub="Try a different search term." />
        : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Date</th>
                  <th>Materials Used</th>
                  <th>Daily Cost</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <tr key={log._id} className="cursor-pointer" onClick={() => onOpen(log, "site")}>
                    <td>
                      <p className="font-semibold text-foreground text-sm">{log.project?.title || "Unknown Project"}</p>
                    </td>
                    <td className="text-foreground-muted">{fmt(log.date)}</td>
                    <td>
                      <span className="font-semibold text-foreground">{log.materials?.length || 0}</span>
                      <span className="text-foreground-muted text-xs ml-1">items</span>
                    </td>
                    <td className="font-semibold text-foreground">
                      {fmtNPR(log.materials?.reduce((s, m) => s + (m.cost || 0), 0))}
                    </td>
                    <td className="max-w-xs">
                      <p className="text-foreground-muted text-xs truncate">{log.notes || "—"}</p>
                    </td>
                    <td>
                      <button className="text-primary text-xs font-semibold hover:underline">View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </div>
  );
};

/* ══════════════════════════════
   BILL REPORTS — project budget vs expenses
══════════════════════════════ */
const BillReportsTab = ({ data, onOpen }) => {
  const { sorted, toggle, SortIcon } = useSortable(data, "createdAt");

  if (data.length === 0)
    return <EmptyState icon={FileText} title="No bill reports" sub="Project bill summaries will appear here once projects have financial activity." />;

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th className="sortable" onClick={() => toggle("title")}>
              <span className="flex items-center gap-1">Project <SortIcon k="title" /></span>
            </th>
            <th>Status</th>
            <th className="sortable" onClick={() => toggle("budget")}>
              <span className="flex items-center gap-1">Budget <SortIcon k="budget" /></span>
            </th>
            <th className="sortable" onClick={() => toggle("totalCost")}>
              <span className="flex items-center gap-1">Total Cost <SortIcon k="totalCost" /></span>
            </th>
            <th>Variance</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map(project => {
            const variance = (project.budget || 0) - (project.totalCost || 0);
            return (
              <tr key={project._id} className="cursor-pointer" onClick={() => onOpen(project, "bill")}>
                <td>
                  <p className="font-semibold text-foreground text-sm">{project.title}</p>
                  {project.location && <p className="text-xs text-foreground-muted">{project.location}</p>}
                </td>
                <td>{pill(project.status || "Active")}</td>
                <td className="font-semibold text-foreground">{fmtNPR(project.budget)}</td>
                <td className="font-semibold text-foreground">{fmtNPR(project.totalCost)}</td>
                <td>
                  <span className={`font-semibold text-sm ${variance >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                    {variance >= 0 ? "+" : ""}{fmtNPR(variance)}
                  </span>
                </td>
                <td>
                  <button className="text-primary text-xs font-semibold hover:underline">View</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

/* ══════════════════════════════
   PAYMENT REPORTS — full sortable table
══════════════════════════════ */
const PaymentReportsTab = ({ data, onOpen }) => {
  const [q, setQ]                       = useState("");
  const [statusF, setStatusF]           = useState("All");
  const filtered = data.filter(r => {
    const qMatch = !q || r.projectId?.title?.toLowerCase().includes(q.toLowerCase()) || r.supplierId?.name?.toLowerCase().includes(q.toLowerCase());
    const sMatch = statusF === "All" || r.paymentStatus === statusF;
    return qMatch && sMatch;
  });
  const { sorted, toggle, SortIcon }    = useSortable(filtered, "createdAt");
  const statuses = ["All", ...new Set(data.map(r => r.paymentStatus).filter(Boolean))];

  if (data.length === 0)
    return <EmptyState icon={Receipt} title="No payment records" sub="Contractor and supplier payment records will appear here." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="search-wrapper flex-1">
          <Search size={13} className="search-icon" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by project or supplier…"
            className="text-sm" style={{ paddingLeft: "2.25rem", paddingTop: "0.55rem", paddingBottom: "0.55rem" }} />
        </div>
        <div className="filter-row">
          {statuses.map(s => (
            <button key={s} className={`filter-pill ${statusF === s ? "active" : ""}`} onClick={() => setStatusF(s)}>{s}</button>
          ))}
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle("createdAt")}>
                <span className="flex items-center gap-1">Date <SortIcon k="createdAt" /></span>
              </th>
              <th>Project</th>
              <th>Supplier</th>
              <th className="sortable" onClick={() => toggle("totalAmount")}>
                <span className="flex items-center gap-1">Amount <SortIcon k="totalAmount" /></span>
              </th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0
              ? <tr><td colSpan={6} className="py-12 text-center text-foreground-muted text-sm">No results match your filters.</td></tr>
              : sorted.map(pr => (
                <tr key={pr._id} className="cursor-pointer" onClick={() => onOpen(pr, "payment")}>
                  <td className="text-foreground-muted">{fmt(pr.createdAt)}</td>
                  <td className="font-semibold text-foreground text-sm">{pr.projectId?.title || "N/A"}</td>
                  <td className="text-foreground-muted">{pr.supplierId?.name || "N/A"}</td>
                  <td className="font-semibold text-amber-500">{fmtNPR(pr.totalAmount)}</td>
                  <td>{pill(pr.paymentStatus)}</td>
                  <td>
                    <button className="text-primary text-xs font-semibold hover:underline">View</button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
      <p className="text-xs text-foreground-muted">{sorted.length} record{sorted.length !== 1 ? "s" : ""}</p>
    </div>
  );
};

/* ══════════════════════════════
   PURCHASE REPORTS
══════════════════════════════ */
const PurchaseReportsTab = ({ data, onOpen }) => {
  const [q, setQ]                       = useState("");
  const [statusF, setStatusF]           = useState("All");
  const filtered = data.filter(r => {
    const qMatch = !q || r.material?.toLowerCase().includes(q.toLowerCase()) || r.projectId?.title?.toLowerCase().includes(q.toLowerCase());
    const sMatch = statusF === "All" || r.status === statusF;
    return qMatch && sMatch;
  });
  const { sorted, toggle, SortIcon }    = useSortable(filtered, "createdAt");
  const statuses = ["All", ...new Set(data.map(r => r.status).filter(Boolean))];

  if (data.length === 0)
    return <EmptyState icon={BarChart2} title="No purchase reports" sub="Material purchase orders and procurement logs will appear here." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="search-wrapper flex-1">
          <Search size={13} className="search-icon" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by material or project…"
            className="text-sm" style={{ paddingLeft: "2.25rem", paddingTop: "0.55rem", paddingBottom: "0.55rem" }} />
        </div>
        <div className="filter-row">
          {statuses.map(s => (
            <button key={s} className={`filter-pill ${statusF === s ? "active" : ""}`} onClick={() => setStatusF(s)}>{s}</button>
          ))}
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle("createdAt")}>
                <span className="flex items-center gap-1">Date <SortIcon k="createdAt" /></span>
              </th>
              <th>Material</th>
              <th>Project</th>
              <th className="sortable" onClick={() => toggle("totalAmount")}>
                <span className="flex items-center gap-1">Amount <SortIcon k="totalAmount" /></span>
              </th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0
              ? <tr><td colSpan={6} className="py-12 text-center text-foreground-muted text-sm">No results match your filters.</td></tr>
              : sorted.map(pr => (
                <tr key={pr._id} className="cursor-pointer" onClick={() => onOpen(pr, "purchase")}>
                  <td className="text-foreground-muted">{fmt(pr.createdAt)}</td>
                  <td className="font-semibold text-foreground text-sm">{pr.material || "N/A"}</td>
                  <td className="text-foreground-muted">{pr.projectId?.title || "N/A"}</td>
                  <td className="font-semibold text-blue-400">{fmtNPR(pr.totalAmount)}</td>
                  <td>{pill(pr.status || "Pending")}</td>
                  <td>
                    <button className="text-primary text-xs font-semibold hover:underline">View</button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
      <p className="text-xs text-foreground-muted">{sorted.length} record{sorted.length !== 1 ? "s" : ""}</p>
    </div>
  );
};

/* ══════════════════════════════════════════
   MAIN REPORTS PAGE
══════════════════════════════════════════ */
const Reports = ({ projectId }) => {
  const { user }          = useContext(AuthContext);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [msg, setMsg]                   = useState({ type: "", text: "" });
  const [downloading, setDownloading]   = useState(false);
  const [activeTab, setActiveTab]       = useState("site");

  const [reportsData, setReportsData] = useState({
    siteReports: [], billReports: [], paymentReports: [], purchaseReports: []
  });

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      const res = await getReports(token);
      if (res.success && res.data) {
        let data = res.data;
        if (projectId) {
          data = {
            siteReports:    (data.siteReports    || []).filter(r => (r.projectId?._id || r.projectId || r.project?._id || r.project) === projectId),
            billReports:    (data.billReports    || []).filter(r => r._id === projectId),
            paymentReports: (data.paymentReports || []).filter(r => (r.projectId?._id || r.projectId) === projectId),
            purchaseReports:(data.purchaseReports|| []).filter(r => (r.projectId?._id || r.projectId) === projectId),
          };
        }
        setReportsData(data);
      } else {
        setError(res.message || "Failed to fetch reports.");
      }
    } catch {
      setError("Error loading reports. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchReportData(); }, [fetchReportData]);

  const tabs = [
    { id: "site",     label: "Daily Logs",      icon: <ClipboardList size={15} />,  count: reportsData.siteReports.length },
    { id: "bill",     label: "Bill Reports",    icon: <FileText size={15} />,      count: reportsData.billReports.length },
    { id: "payment",  label: "Payments",        icon: <Receipt size={15} />,       count: reportsData.paymentReports.length },
    { id: "purchase", label: "Procurement",     icon: <BarChart2 size={15} />,     count: reportsData.purchaseReports.length },
  ];

  const handleDownload = () => {
    if (!selectedReport) return;
    setDownloading(true);
    generateReportPdf(selectedReport.data, selectedReport.type);
    setTimeout(() => {
      setDownloading(false);
      setMsg({ type: "success", text: "Report downloaded successfully." });
      setTimeout(() => setMsg({ type: "", text: "" }), 3000);
    }, 1800);
  };

  if (loading) return <Loading message="Loading reports…" />;

  return (
    <div className={projectId ? "" : "page-container"}>
      {!projectId && <Breadcrumbs />}

      {/* ─── Header ─── */}
      {!projectId && (
        <div className="mb-8 pb-5 border-b border-border">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">Analytics</p>
          <h1 className="text-2xl font-black tracking-tight text-foreground">Reporting & Analytics</h1>
          <p className="text-sm text-foreground-muted mt-0.5">
            Centralised view of site logs, project bills, payment records, and procurement activity.
          </p>
        </div>
      )}

      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {msg.text && msg.type === "success" && <SuccessNotification message={msg.text} onClose={() => setMsg({ type: "", text: "" })} />}

      {/* ─── Summary row ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${
              activeTab === t.id
                ? "border-primary/40 bg-primary/5"
                : "border-border bg-card hover:border-primary/20"
            }`}
          >
            <span className={`shrink-0 ${activeTab === t.id ? "text-primary" : "text-foreground-muted"}`}>{t.icon}</span>
            <div>
              <p className={`text-lg font-black leading-none ${activeTab === t.id ? "text-primary" : "text-foreground"}`}>{t.count}</p>
              <p className="text-[10px] text-foreground-muted uppercase tracking-wide mt-0.5">{t.label}</p>
            </div>
          </button>
        ))}
      </div>

      {/* ─── Tab bar ─── */}
      <div className="tab-bar mb-6">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`tab-item ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon}
            {t.label}
            {t.count > 0 && (
              <span className={`ml-1 text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                activeTab === t.id ? "bg-primary/20 text-primary" : "bg-foreground/8 text-foreground-muted"
              }`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ─── Tab content ─── */}
      <div className="animate-fade-in">
        {activeTab === "site"     && <SiteReportsTab     data={reportsData.siteReports}    onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
        {activeTab === "bill"     && <BillReportsTab     data={reportsData.billReports}    onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
        {activeTab === "payment"  && <PaymentReportsTab  data={reportsData.paymentReports} onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
        {activeTab === "purchase" && <PurchaseReportsTab data={reportsData.purchaseReports}onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
      </div>

      {/* ─── Report detail modal ─── */}
      {selectedReport && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
          <div className="bg-card border border-border w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            {/* modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-foreground/[0.02] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0">
                  {selectedReport.type === "site"    ? <ClipboardList size={17} /> :
                   selectedReport.type === "bill"    ? <FileText size={17} />     :
                   selectedReport.type === "payment" ? <Receipt size={17} />      :
                   <BarChart2 size={17} />}
                </div>
                <div>
                  <h2 className="font-bold text-foreground text-sm">
                    {selectedReport.type === "site"    ? "Site Report Details" :
                     selectedReport.type === "bill"    ? "Project Bill Details" :
                     selectedReport.type === "payment" ? "Payment Record"       :
                     "Purchase Record"}
                  </h2>
                  <p className="text-xs text-foreground-muted">{fmt(selectedReport.data.date || selectedReport.data.createdAt)}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-xl bg-foreground/5 text-foreground-muted hover:text-foreground hover:bg-foreground/10 transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* modal body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {selectedReport.type === "site" && (
                <>
                  <dl className="grid grid-cols-2 gap-4">
                    {[
                      { label: "Project",       value: selectedReport.data.project?.title || "N/A" },
                      { label: "Date",          value: fmt(selectedReport.data.date) },
                      { label: "Materials",     value: `${selectedReport.data.materials?.length || 0} items` },
                      { label: "Total Cost",    value: fmtNPR(selectedReport.data.materials?.reduce((s, m) => s + (m.cost || 0), 0)) },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-foreground/5 border border-border rounded-xl p-3">
                        <dt className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{label}</dt>
                        <dd className="font-semibold text-foreground text-sm">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {selectedReport.data.notes && (
                    <div className="p-4 border border-border rounded-xl bg-foreground/[0.02]">
                      <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1">Notes</p>
                      <p className="text-sm text-foreground-muted italic">{selectedReport.data.notes}</p>
                    </div>
                  )}
                  {(selectedReport.data.feedback || selectedReport.data.rating) && (
                    <FeedbackBlock data={selectedReport.data} label="Site Review" />
                  )}
                  {(selectedReport.data.project?.clients || []).some(c => (c?._id || c) === user?._id) && !selectedReport.data.feedback && (
                    <ClientFeedback type="log" id={selectedReport.data._id} onSuccess={() => { fetchReportData(); }} />
                  )}
                </>
              )}

              {selectedReport.type === "bill" && (
                <dl className="space-y-3">
                  {[
                    { label: "Project",    value: selectedReport.data.title },
                    { label: "Status",     value: selectedReport.data.status || "Active" },
                    { label: "Budget",     value: fmtNPR(selectedReport.data.budget) },
                    { label: "Total Cost", value: fmtNPR(selectedReport.data.totalCost) },
                    { label: "Variance",   value: fmtNPR((selectedReport.data.budget || 0) - (selectedReport.data.totalCost || 0)) },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between py-3 border-b border-border last:border-none">
                      <dt className="text-sm text-foreground-muted">{label}</dt>
                      <dd className="font-semibold text-foreground text-sm">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {(selectedReport.type === "payment" || selectedReport.type === "purchase") && (
                <>
                  <dl className="space-y-3">
                    {[
                      { label: "Project",  value: selectedReport.data.projectId?.title || "N/A" },
                      ...(selectedReport.type === "payment"
                        ? [{ label: "Supplier", value: selectedReport.data.supplierId?.name || "N/A" }]
                        : [{ label: "Material", value: selectedReport.data.material || "N/A" }]),
                      { label: "Amount",   value: fmtNPR(selectedReport.data.totalAmount) },
                      { label: "Status",   value: selectedReport.data.paymentStatus || selectedReport.data.status || "Pending" },
                      { label: "Date",     value: fmt(selectedReport.data.createdAt) },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-center justify-between py-3 border-b border-border last:border-none">
                        <dt className="text-sm text-foreground-muted">{label}</dt>
                        <dd className="font-semibold text-foreground text-sm">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {(selectedReport.data.feedback || selectedReport.data.rating) && (
                    <FeedbackBlock data={selectedReport.data} label="Client Evaluation" />
                  )}
                  {(selectedReport.data.projectId?.clients || []).some(c => (c?._id || c) === user?._id) && !selectedReport.data.feedback && (
                    <ClientFeedback type="request" id={selectedReport.data._id} onSuccess={() => { fetchReportData(); }} />
                  )}
                </>
              )}
            </div>

            {/* modal footer */}
            <div className="px-6 py-4 border-t border-border shrink-0">
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="w-full btn btn-primary flex items-center justify-center gap-2 text-sm disabled:opacity-60"
              >
                <Download size={15} />
                {downloading ? "Preparing PDF…" : "Download PDF Report"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Feedback Block ─── */
const FeedbackBlock = ({ data, label }) => (
  <div className="p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl">
    <div className="flex items-center justify-between mb-2">
      <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">{label}</p>
      <div className="flex gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={11} className={i < data.rating ? "text-amber-500 fill-amber-500" : "text-foreground-muted/30"} />
        ))}
      </div>
    </div>
    <p className="text-sm text-foreground-muted italic leading-relaxed">"{data.feedback || "Approved."}"</p>
  </div>
);

export default Reports;
