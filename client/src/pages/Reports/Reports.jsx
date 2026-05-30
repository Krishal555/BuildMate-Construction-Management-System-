import React, { useEffect, useState, useContext, useCallback } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getReports } from "../../services/reportsService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
  ClipboardList,
  Receipt,
  FileText,
  BarChart2,
  Download,
  X,
  Search,
  ChevronUp,
  ChevronDown,
  FileSearch,
  Star,
  Quote,
  TrendingUp,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Info
} from "lucide-react";
import { generateReportPdf } from "../../utils/reportGenerator.js";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import Card from "../../components/ui/Card.jsx";
import Input from "../../components/ui/Input.jsx";
import Table from "../../components/ui/Table.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";

/* ─── helpers ─── */
const fmt = (d) =>
  d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—";
const fmtNPR = (n) => `NPR ${(n || 0).toLocaleString()}`;

const STATUS_PILL = {
  Paid: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  Approved: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Rejected: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  Active: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  Completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
};

const pill = (s = "Pending") =>
  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${STATUS_PILL[s] || STATUS_PILL.Pending}`}>{s}</span>;

/* ─── empty state ─── */
const EmptyState = ({ icon: Icon, title, sub }) => (
  <div className="bg-card border border-border rounded-2xl p-8 text-center max-w-lg mx-auto space-y-4 my-8 shadow-2xs">
    <div className="w-12 h-12 rounded-2xl bg-foreground/5 border border-border flex items-center justify-center text-foreground-muted mx-auto">
      <Icon size={20} />
    </div>
    <div>
      <p className="font-bold text-foreground text-sm">{title}</p>
      <p className="text-xs text-foreground-muted mt-1 leading-relaxed">{sub}</p>
    </div>
  </div>
);

/* ─── sortable table hook ─── */
const useSortable = (data, defaultKey) => {
  const [sortKey, setSortKey] = useState(defaultKey);
  const [sortDir, setSortDir] = useState("desc");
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
    ? <ChevronUp size={11} className="opacity-25" />
    : sortDir === "asc"
      ? <ChevronUp size={11} className="text-primary" />
      : <ChevronDown size={11} className="text-primary" />;
  return { sorted, sortKey, sortDir, toggle, SortIcon };
};

/* ══════════════════════════════
   SITE REPORTS — Daily progress logs
══════════════════════════════ */
const SiteReportsTab = ({ data, onOpen }) => {
  const [q, setQ] = useState("");
  const filtered = data.filter(r =>
    !q ||
    r.project?.title?.toLowerCase().includes(q.toLowerCase()) ||
    r.notes?.toLowerCase().includes(q.toLowerCase())
  );

  if (data.length === 0)
    return <EmptyState icon={ClipboardList} title="No site logs captured" sub="Daily site audits and progress logs will be displayed here once engineers submit field summaries." />;

  return (
    <div className="space-y-4">
      <div className="relative w-full max-w-sm">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted/60" />
        <input
          type="text"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search site reports..."
          className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition-colors shadow-2xs"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FileSearch} title="No results matched" sub="Try searching for another keyword or check log parameters." />
      ) : (
        <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-2xs">
          <Table columns={["Project Name", "Audit Date", "Materials Tracked", "Reported Daily Cost", "Audit Notes", "Actions"]}>
            {filtered.map(log => (
              <tr key={log._id} className="cursor-pointer hover:bg-foreground/[0.01]" onClick={() => onOpen(log, "site")}>
                <td className="px-6 py-4">
                  <p className="font-semibold text-xs text-foreground">{log.project?.title || "Unknown Project"}</p>
                </td>
                <td className="px-6 py-4 text-foreground-muted text-xs font-medium">{fmt(log.date)}</td>
                <td className="px-6 py-4 text-xs font-medium">
                  <span className="font-bold text-foreground">{log.materials?.length || 0}</span>
                  <span className="text-foreground-muted text-[11px] ml-1">items</span>
                </td>
                <td className="px-6 py-4 font-bold text-xs text-foreground">
                  {fmtNPR(log.materials?.reduce((s, m) => s + (m.cost || 0), 0))}
                </td>
                <td className="px-6 py-4 max-w-xs">
                  <p className="text-foreground-muted text-xs truncate">{log.notes || "—"}</p>
                </td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="sm" className="px-2 py-1 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">View Details</Button>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════
   BILL REPORTS — project budget vs expenses
══════════════════════════════ */
const BillReportsTab = ({ data, onOpen }) => {
  const { sorted, toggle, SortIcon } = useSortable(data, "createdAt");

  if (data.length === 0)
    return <EmptyState icon={FileText} title="No ledger reports" sub="Budget sheets and financial estimates will appear once active cost parameters are registered." />;

  return (
    <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-2xs">
      <Table columns={["Project Name", "License Status", "Target Budget", "Aggregated Expenses", "Net Variance", "Actions"]}>
        {sorted.map(project => {
          const variance = (project.budget || 0) - (project.totalCost || 0);
          return (
            <tr key={project._id} className="cursor-pointer hover:bg-foreground/[0.01]" onClick={() => onOpen(project, "bill")}>
              <td className="px-6 py-4">
                <p className="font-semibold text-xs text-foreground">{project.title}</p>
                {project.location && <p className="text-[11px] text-foreground-muted mt-0.5">{project.location}</p>}
              </td>
              <td className="px-6 py-4">{pill(project.status || "Active")}</td>
              <td className="px-6 py-4 font-bold text-xs text-foreground">{fmtNPR(project.budget)}</td>
              <td className="px-6 py-4 font-bold text-xs text-foreground">{fmtNPR(project.totalCost)}</td>
              <td className="px-6 py-4">
                <span className={`font-bold text-xs ${variance >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {variance >= 0 ? "+" : ""}{fmtNPR(variance)}
                </span>
              </td>
              <td className="px-6 py-4 text-right">
                <Button variant="ghost" size="sm" className="px-2 py-1 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">View Details</Button>
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
};

/* ══════════════════════════════
   PAYMENT REPORTS — full sortable table
══════════════════════════════ */
const PaymentReportsTab = ({ data, onOpen }) => {
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("All");
  const filtered = data.filter(r => {
    const qMatch = !q || r.projectId?.title?.toLowerCase().includes(q.toLowerCase()) || r.supplierId?.name?.toLowerCase().includes(q.toLowerCase());
    const sMatch = statusF === "All" || r.paymentStatus === statusF;
    return qMatch && sMatch;
  });
  const { sorted, toggle, SortIcon } = useSortable(filtered, "createdAt");
  const statuses = ["All", ...new Set(data.map(r => r.paymentStatus).filter(Boolean))];

  if (data.length === 0)
    return <EmptyState icon={Receipt} title="No payment ledger entries" sub="Supplier settlements, contractor invoices, and pay logs will be displayed here." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted/60" />
          <input
            type="text"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search by project or supplier..."
            className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition-colors shadow-2xs"
          />
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {statuses.map(s => (
            <button
              key={s}
              className={`text-xs font-semibold px-3 py-1 rounded-full border transition-all ${statusF === s
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "border-border text-foreground-muted hover:border-border-strong hover:bg-foreground/5"
                }`}
              onClick={() => setStatusF(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-2xs">
        <Table columns={["Invoice Date", "Project Workspace", "Recipient Supplier", "Total Amount", "Status State", "Actions"]}>
          {sorted.length === 0 ? (
            <tr><td colSpan={6} className="py-12 text-center text-foreground-muted text-xs font-medium">No results matched the specified filter configurations.</td></tr>
          ) : (
            sorted.map(pr => (
              <tr key={pr._id} className="cursor-pointer hover:bg-foreground/[0.01]" onClick={() => onOpen(pr, "payment")}>
                <td className="px-6 py-4 text-foreground-muted text-xs font-medium">{fmt(pr.createdAt)}</td>
                <td className="px-6 py-4 font-semibold text-xs text-foreground">{pr.projectId?.title || "N/A"}</td>
                <td className="px-6 py-4 text-foreground-muted text-xs font-medium">{pr.supplierId?.name || "N/A"}</td>
                <td className="px-6 py-4 font-bold text-xs text-amber-500">{fmtNPR(pr.totalAmount)}</td>
                <td className="px-6 py-4">{pill(pr.paymentStatus)}</td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="sm" className="px-2 py-1 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">View Details</Button>
                </td>
              </tr>
            ))
          )}
        </Table>
      </div>
      <p className="text-[11px] font-bold text-foreground-muted">{sorted.length} transaction record{sorted.length !== 1 ? "s" : ""} logged</p>
    </div>
  );
};

/* ─── PURCHASE REPORTS ─── */
const PurchaseReportsTab = ({ data, onOpen }) => {
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("All");
  const filtered = data.filter(r => {
    const qMatch = !q || r.material?.toLowerCase().includes(q.toLowerCase()) || r.projectId?.title?.toLowerCase().includes(q.toLowerCase());
    const sMatch = statusF === "All" || r.status === statusF;
    return qMatch && sMatch;
  });
  const { sorted, toggle, SortIcon } = useSortable(filtered, "createdAt");
  const statuses = ["All", ...new Set(data.map(r => r.status).filter(Boolean))];

  if (data.length === 0)
    return <EmptyState icon={BarChart2} title="No procurement reports" sub="Material dispatch manifests and supply statistics will appear here." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted/60" />
          <input
            type="text"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search by material or project..."
            className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition-colors shadow-2xs"
          />
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {statuses.map(s => (
            <button
              key={s}
              className={`text-xs font-semibold px-3 py-1 rounded-full border transition-all ${statusF === s
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "border-border text-foreground-muted hover:border-border-strong hover:bg-foreground/5"
                }`}
              onClick={() => setStatusF(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-2xs">
        <Table columns={["Manifest Date", "Material Cargo", "Project Workspace", "Total Amount", "Dispatch Status", "Actions"]}>
          {sorted.length === 0 ? (
            <tr><td colSpan={6} className="py-12 text-center text-foreground-muted text-xs font-medium">No results matched the specified filter configurations.</td></tr>
          ) : (
            sorted.map(pr => (
              <tr key={pr._id} className="cursor-pointer hover:bg-foreground/[0.01]" onClick={() => onOpen(pr, "purchase")}>
                <td className="px-6 py-4 text-foreground-muted text-xs font-medium">{fmt(pr.createdAt)}</td>
                <td className="px-6 py-4 font-semibold text-xs text-foreground">{pr.material || "N/A"}</td>
                <td className="px-6 py-4 text-foreground-muted text-xs font-medium">{pr.projectId?.title || "N/A"}</td>
                <td className="px-6 py-4 font-bold text-xs text-blue-500">{fmtNPR(pr.totalAmount)}</td>
                <td className="px-6 py-4">{pill(pr.status || "Pending")}</td>
                <td className="px-6 py-4 text-right">
                  <Button variant="ghost" size="sm" className="px-2 py-1 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg">View Details</Button>
                </td>
              </tr>
            ))
          )}
        </Table>
      </div>
      <p className="text-[11px] font-bold text-foreground-muted">{sorted.length} manifest entry{sorted.length !== 1 ? "s" : ""} logged</p>
    </div>
  );
};

/* ══════════════════════════════════════════
   MAIN REPORTS PAGE
══════════════════════════════════════════ */
const Reports = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState("site");

  const [reportsData, setReportsData] = useState({
    siteReports: [], billReports: [], paymentReports: [], purchaseReports: []
  });

  const fetchReportData = useCallback(async (signal) => {
    setLoading(true);
    const token = localStorage.getItem("token");
    try {
      const res = await getReports(token);
      if (signal.aborted) return;
      if (res.success && res.data) {
        let data = res.data;
        if (projectId) {
          data = {
            siteReports: (data.siteReports || []).filter(r => (r.projectId?._id || r.projectId || r.project?._id || r.project) === projectId),
            billReports: (data.billReports || []).filter(r => r._id === projectId),
            paymentReports: (data.paymentReports || []).filter(r => (r.projectId?._id || r.projectId) === projectId),
            purchaseReports: (data.purchaseReports || []).filter(r => (r.projectId?._id || r.projectId) === projectId),
          };
        }
        if (signal.aborted) return;
        setReportsData(data);
      } else {
        setError(res.message || "Failed to fetch reports.");
      }
    } catch {
      if (!signal.aborted) setError("Error loading reports. Please try again.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchReportData(ctrl.signal);
    return () => ctrl.abort();
  }, [fetchReportData]);

  const tabs = [
    { id: "site", label: "Daily logs", icon: <ClipboardList size={14} />, count: reportsData.siteReports.length },
    { id: "bill", label: "Ledger status", icon: <FileText size={14} />, count: reportsData.billReports.length },
    { id: "payment", label: "Payments", icon: <Receipt size={14} />, count: reportsData.paymentReports.length },
    { id: "purchase", label: "Procurements", icon: <BarChart2 size={14} />, count: reportsData.purchaseReports.length },
  ];

  const handleDownload = () => {
    if (!selectedReport) return;
    setDownloading(true);
    generateReportPdf(selectedReport.data, selectedReport.type);
    setTimeout(() => {
      setDownloading(false);
      setMsg({ type: "success", text: "PDF report downloaded successfully." });
      setTimeout(() => setMsg({ type: "", text: "" }), 3000);
    }, 1800);
  };

  if (loading) return <Loading message="Loading reports and cost charts…" />;

  return (
    <div className={projectId ? "space-y-6" : "max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6"}>
      {!projectId && <Breadcrumbs />}

      {/* ─── Header ─── */}
      {!projectId && (
        <PageHeader
          className="mb-6"
          eyebrow="BI Analytics"
          title="Regulatory & Cost Reporting"
          description="Consolidated overview of site log indicators, project variances, supplier pay slips, and logistic flows."
        />
      )}

      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {msg.text && msg.type === "success" && <SuccessNotification message={msg.text} onClose={() => setMsg({ type: "", text: "" })} />}

      {/* ─── Summary stats row ─── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-3.5 p-5 rounded-2xl border transition-all text-left active:scale-98 select-none shadow-2xs ${activeTab === t.id
                ? "border-primary/30 bg-primary/5"
                : "border-border bg-card hover:border-border-strong hover:bg-foreground/[0.01]"
              }`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${activeTab === t.id
                ? "bg-primary/20 border-primary/20 text-primary animate-pulse"
                : "bg-foreground/5 border-border text-foreground-muted"
              }`}>
              {t.icon}
            </div>
            <div>
              <p className={`text-base font-bold font-mono leading-none ${activeTab === t.id ? "text-primary" : "text-foreground"}`}>{t.count}</p>
              <p className="text-[10px] text-foreground-muted font-bold uppercase tracking-wider mt-1">{t.label}</p>
            </div>
          </button>
        ))}
      </div>

      {/* ─── Tab Content Panel ─── */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-2xs space-y-6">
        <div className="flex gap-2 flex-wrap pb-4 border-b border-border select-none">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl transition-all active:scale-95 border ${activeTab === t.id
                  ? "bg-primary/5 border-primary/20 text-primary shadow-xs"
                  : "bg-transparent border-transparent text-foreground-muted hover:bg-foreground/5 hover:border-border"
                }`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.count > 0 && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${activeTab === t.id ? "bg-primary/20 text-primary" : "bg-foreground/5 text-foreground-muted"
                  }`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="animate-in fade-in duration-300">
          {activeTab === "site" && <SiteReportsTab data={reportsData.siteReports} onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
          {activeTab === "bill" && <BillReportsTab data={reportsData.billReports} onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
          {activeTab === "payment" && <PaymentReportsTab data={reportsData.paymentReports} onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
          {activeTab === "purchase" && <PurchaseReportsTab data={reportsData.purchaseReports} onOpen={(d, t) => setSelectedReport({ data: d, type: t })} />}
        </div>
      </div>

      {/* ─── Detail Modal ─── */}
      {selectedReport && (
        <Modal
          title={selectedReport.type === "site" ? "Daily Field Log Details" :
            selectedReport.type === "bill" ? "Target Budget Evaluation" :
              selectedReport.type === "payment" ? "Supplier Settlement Slip" :
                "Material Cargo Voucher"}
          onClose={() => setSelectedReport(null)}
          maxWidth="max-w-xl"
          footer={(
            <Button
              onClick={handleDownload}
              disabled={downloading}
              className="w-full text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Download size={13} className="shrink-0" />
              <span>{downloading ? "Preparing technical PDF..." : "Download Certified PDF"}</span>
            </Button>
          )}
        >
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shrink-0 select-none">
                {selectedReport.type === "site" ? <ClipboardList size={14} /> :
                  selectedReport.type === "bill" ? <FileText size={14} /> :
                    selectedReport.type === "payment" ? <Receipt size={14} /> :
                      <BarChart2 size={14} />}
              </div>
              <p className="text-xs font-bold text-foreground">Report Meta Log</p>
            </div>
            <p className="text-[11px] font-semibold text-foreground-muted">{fmt(selectedReport.data.date || selectedReport.data.createdAt)}</p>
          </div>

          <div className="py-4 space-y-4 max-h-[360px] overflow-y-auto">
            {selectedReport.type === "site" && (
              <>
                <div className="grid grid-cols-2 gap-3.5">
                  {[
                    { label: "Project Title", value: selectedReport.data.project?.title || "N/A" },
                    { label: "Audit Date", value: fmt(selectedReport.data.date) },
                    { label: "Materials Count", value: `${selectedReport.data.materials?.length || 0} unique assets` },
                    { label: "Reported Cost", value: fmtNPR(selectedReport.data.materials?.reduce((s, m) => s + (m.cost || 0), 0)) },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-foreground/[0.02] border border-border rounded-xl p-3 shadow-2xs">
                      <dt className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">{label}</dt>
                      <dd className="font-semibold text-foreground text-xs">{value}</dd>
                    </div>
                  ))}
                </div>
                {selectedReport.data.notes && (
                  <div className="p-3 border border-border rounded-xl bg-foreground/[0.01]">
                    <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-wider mb-1">Field Observations</p>
                    <p className="text-xs text-foreground-muted italic leading-relaxed">"{selectedReport.data.notes}"</p>
                  </div>
                )}
                {(selectedReport.data.feedback || selectedReport.data.rating) && (
                  <FeedbackBlock data={selectedReport.data} label="Client Assessment" />
                )}
                {(selectedReport.data.project?.clients || []).some(c => (c?._id || c) === user?._id) && !selectedReport.data.feedback && (
                  <ClientFeedback type="log" id={selectedReport.data._id} onSuccess={() => { fetchReportData(); }} />
                )}
              </>
            )}

            {selectedReport.type === "bill" && (
              <div className="border border-border rounded-xl divide-y divide-border overflow-hidden">
                {[
                  { label: "Project Workspace", value: selectedReport.data.title },
                  { label: "Status State", value: selectedReport.data.status || "Active" },
                  { label: "Target Budget", value: fmtNPR(selectedReport.data.budget) },
                  { label: "Aggregated Cost", value: fmtNPR(selectedReport.data.totalCost) },
                  { label: "Total Variance", value: fmtNPR((selectedReport.data.budget || 0) - (selectedReport.data.totalCost || 0)) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between p-3 bg-foreground/[0.01]">
                    <dt className="text-xs font-semibold text-foreground-muted">{label}</dt>
                    <dd className="font-bold text-xs text-foreground">{value}</dd>
                  </div>
                ))}
              </div>
            )}

            {(selectedReport.type === "payment" || selectedReport.type === "purchase") && (
              <>
                <div className="border border-border rounded-xl divide-y divide-border overflow-hidden">
                  {[
                    { label: "Project Workspace", value: selectedReport.data.projectId?.title || "N/A" },
                    ...(selectedReport.type === "payment"
                      ? [{ label: "Recipient Supplier", value: selectedReport.data.supplierId?.name || "N/A" }]
                      : [{ label: "Material Item", value: selectedReport.data.material || "N/A" }]),
                    { label: "Voucher Amount", value: fmtNPR(selectedReport.data.totalAmount) },
                    { label: "Ledger Status", value: selectedReport.data.paymentStatus || selectedReport.data.status || "Pending" },
                    { label: "Voucher Date", value: fmt(selectedReport.data.createdAt) },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between p-3 bg-foreground/[0.01]">
                      <dt className="text-xs font-semibold text-foreground-muted">{label}</dt>
                      <dd className="font-bold text-xs text-foreground">{value}</dd>
                    </div>
                  ))}
                </div>
                {(selectedReport.data.feedback || selectedReport.data.rating) && (
                  <FeedbackBlock data={selectedReport.data} label="Client Assessment" />
                )}
                {(selectedReport.data.projectId?.clients || []).some(c => (c?._id || c) === user?._id) && !selectedReport.data.feedback && (
                  <ClientFeedback type="request" id={selectedReport.data._id} onSuccess={() => { fetchReportData(); }} />
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

/* ─── Feedback Block ─── */
const FeedbackBlock = ({ data, label }) => (
  <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl space-y-2">
    <div className="flex items-center justify-between">
      <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">{label}</p>
      <div className="flex gap-0.5 select-none">
        {[...Array(5)].map((_, i) => (
          <Star key={i} size={11} className={i < data.rating ? "text-amber-500 fill-amber-500 shrink-0" : "text-foreground-muted/30 shrink-0"} />
        ))}
      </div>
    </div>
    <div className="flex gap-2 items-start">
      <Quote size={12} className="text-amber-500/50 shrink-0 mt-0.5" />
      <p className="text-xs text-foreground-muted italic leading-relaxed">"{data.feedback || "Audited and verified."}"</p>
    </div>
  </div>
);

export default Reports;
