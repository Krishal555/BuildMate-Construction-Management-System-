import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjects, getDailyLogs, createDailyLog, getMaterialsByProject } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Card from "../../components/ui/Card.jsx";
import Input from "../../components/ui/Input.jsx";
import {
  Plus,
  Image,
  Calendar,
  History,
  CheckCircle2,
  Trash2,
  ListTodo,
  X,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Star,
  Quote,
  Clock,
  Camera,
  AlertTriangle,
  Info
} from "lucide-react";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";
import Button from "../../components/ui/Button.jsx";

/* ── tiny helpers ── */
const fmt = (n) =>
  new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(n);

const inputCls =
  "w-full px-3.5 py-2.5 bg-foreground/[0.03] border border-border/80 rounded-xl text-xs font-semibold text-foreground placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary transition-all shadow-2xs disabled:opacity-50";

const FieldLabel = ({ children }) => (
  <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted mb-1.5 flex items-center gap-1.5">{children}</p>
);

const DailyTracking = ({ projectId, highlightId }) => {
  const { user } = useContext(AuthContext);
  const isClient = user?.role === "client";

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProj] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);

  // Auto-select and scroll to highlighted log
  useEffect(() => {
    if (highlightId && logs.length > 0) {
      const highLog = logs.find(l => l._id === highlightId);
      if (highLog) {
        setSelectedLog(highLog);
        setTimeout(() => {
          const el = document.getElementById(`log-${highlightId}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 500);
      }
    }
  }, [highlightId, logs]);

  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60000;
  const localISO = new Date(now - tzOffset).toISOString().slice(0, 16);

  const [logDate, setLogDate] = useState(localISO);
  const [materialEntries, setMatEntries] = useState([]);
  const [proofImage, setProofImage] = useState("");
  const [notes, setNotes] = useState("");
  const [viewMode, setViewMode] = useState("card");
  const [filterDate, setFilterDate] = useState("");

  /* ── fetch projects ── */
  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const data = await getProjects(token);
      if (data?.error) setError(data.error);
      else setProjects(data?.data || data?.projects || (Array.isArray(data) ? data : []));
    } catch { setError("Failed to fetch projects."); }
    finally { setLoading(false); }
  }, []);

  /* ── fetch logs ── */
  const fetchLogs = useCallback(async (pid) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await getDailyLogs(token, pid);
      if (res?.success) {
        const logsList = res.data || res.logs || [];
        setLogs(logsList);
        return logsList;
      }
      setError(res?.message || "Failed to fetch logs."); return [];
    } catch { setError("Error fetching logs."); return []; }
    finally { setLoading(false); }
  }, []);

  /* ── project select ── */
  const handleProjectSelect = useCallback(async (e) => {
    const pid = e.target.value;
    const project = projects.find((p) => p._id === pid);
    setSelectedProj(project);
    if (!project) { setLogs([]); setMatEntries([]); setAvailableToPick([]); return; }

    await fetchLogs(pid);
    const token = localStorage.getItem("token");
    const res = await getMaterialsByProject(token, pid);
    const fetchedMaterials = res.data || (Array.isArray(res) ? res : []);
    setAvailableToPick(fetchedMaterials);

    // Reset entries on project change
    setMatEntries([]);
    setError(""); setSuccess("");
  }, [projects, fetchLogs]);

  useEffect(() => { if (user) fetchProjects(); }, [user, fetchProjects]);
  useEffect(() => {
    if (projectId && projects.length > 0) {
      const p = projects.find((x) => x._id === projectId);
      if (p) handleProjectSelect({ target: { value: projectId } });
    }
  }, [projectId, projects, handleProjectSelect]);

  /* ── material helpers ── */
  const [availableToPick, setAvailableToPick] = useState([]);

  const onPickMaterial = (mId) => {
    const mat = availableToPick.find(m => m._id === mId);
    if (!mat) return;

    // Don't add if already in list
    if (materialEntries.some(e => e.materialName === mat.name)) {
      setError(`${mat.name} has already been registered for daily monitoring.`);
      return;
    }

    const avail = (mat.allocated || 0) - (mat.used || 0);
    setMatEntries(prev => [...prev, {
      _uid: crypto.randomUUID?.() || Math.random().toString(36).slice(2, 11),
      materialName: mat.name,
      unit: mat.unit || "unit",
      unitPrice: mat.rate || 0,
      usedQuantity: 0,
      cost: 0,
      availableQuantity: avail,
      leftQuantity: avail
    }]);
  };

  const updateMat = (idx, field, val) => {
    setMatEntries((prev) => {
      const next = [...prev];
      next[idx][field] = val;
      if (field === "usedQuantity") {
        const usedNum = val === "" ? 0 : Number(val);
        const price = Number(next[idx].unitPrice) || 0;
        next[idx].cost = usedNum * price;
        next[idx].leftQuantity = (next[idx].availableQuantity || 0) - usedNum;
      }
      return next;
    });
  };

  const removeMat = (idx) =>
    setMatEntries((prev) => prev.filter((_, i) => i !== idx));

  /* ── image upload ── */
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onloadend = () => setProofImage(r.result);
    r.readAsDataURL(file);
  };

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject) { setError("Please select a project workspace first."); return; }
    if (!proofImage) { setError("Field confirmation image proof is required."); return; }
    if (!materialEntries.length) { setError("Register at least one material unit cargo entry."); return; }

    // Validation
    const invalid = materialEntries.find(m => m.leftQuantity < 0);
    if (invalid) { setError(`Daily consumption for ${invalid.materialName} exceeds stock reserves.`); return; }

    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await createDailyLog(token, { projectId: selectedProject._id, date: logDate, materials: materialEntries, proofImage, notes });
      if (res?.success) {
        setSuccess("Daily field monitoring log recorded successfully.");
        setProofImage(""); setNotes("");
        await fetchLogs(selectedProject._id);
        const materialRes = await getMaterialsByProject(token, selectedProject._id);
        const fetchedMaterials = materialRes.data || (Array.isArray(materialRes) ? materialRes : []);
        setAvailableToPick(fetchedMaterials);
        setMatEntries([]);
      } else { setError(res?.message || "Failed to commit log."); }
    } catch { setError("An unexpected error occurred during commit."); }
    finally { setLoading(false); }
  };

  const totalCost = materialEntries.reduce((s, m) => s + (m.cost || 0), 0);

  /* ── filtered logs ── */
  const filteredLogs = logs.filter((log) => {
    if (!filterDate || !log.date) return true;
    const d = new Date(log.date);
    const ls = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return ls === filterDate;
  });

  return (
    <div className={projectId ? "space-y-6" : "max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6 animate-in fade-in duration-300"}>
      {!projectId && <Breadcrumbs />}

      {/* ── PAGE HEADER ── */}
      {!projectId && (
        <PageHeader
          eyebrow={isClient ? "Audit monitoring" : "Field updates"}
          title={isClient ? "Daily Log Feed" : "Daily Material Commit logs"}
          description={isClient ? "Keep tabs on overall progress updates and daily material balances." : "Register logs of active site materials, upload verified proof, and maintain structural tracking feeds."}
          className="mb-8"
        />
      )}

      {error && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading && <Loading message="Processing daily updates..." />}

      <div className={`grid grid-cols-1 ${isClient ? "" : "lg:grid-cols-[1fr_420px] items-start"} gap-8`}>
        {/* ── LOG HISTORY ── */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-2xs space-y-5">
          <div className="px-6 py-4 border-b border-border/60 bg-foreground/[0.01] flex items-center justify-between select-none">
            <div className="flex items-center gap-2">
              <History className="text-primary text-sm shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">Project Audit timeline</h3>
            </div>
            {/* View toggle */}
            {selectedProject && logs.length > 0 && (
              <div className="flex bg-foreground/5 border border-border p-0.5 rounded-xl">
                {[{ id: "card", icon: <LayoutGrid size={13} /> }, { id: "list", icon: <List size={13} /> }].map(({ id, icon }) => (
                  <button
                    key={id}
                    onClick={() => setViewMode(id)}
                    className={`p-1.5 rounded-lg transition-all active:scale-95 ${viewMode === id ? "bg-primary text-white shadow-xs" : "text-foreground-muted hover:text-foreground"}`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-6">
            {!selectedProject ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-foreground-muted border border-border">
                  <ListTodo size={20} />
                </div>
                <p className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Select a project space to retrieve feed history</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20 animate-pulse">
                  <CheckCircle2 size={20} />
                </div>
                <p className="text-xs font-bold text-foreground-muted uppercase tracking-wider">All quiet. No activity logs committed yet.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="text-primary/60 shrink-0" size={13} />
                  <div className="relative flex-1">
                    <input
                      type="date"
                      className="w-full px-3 py-2 text-xs font-semibold bg-foreground/[0.03] border border-border/80 shadow-2xs rounded-xl focus:outline-none focus:border-primary text-foreground transition-all cursor-pointer"
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                    />
                    {filterDate && (
                      <button onClick={() => setFilterDate("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground">
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[640px] overflow-y-auto pr-1">
                  {filteredLogs.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-foreground-muted/65 border border-dashed border-border rounded-xl bg-foreground/[0.01]">
                      <p className="text-xs font-bold uppercase tracking-wider">No monitoring logs recorded for this day</p>
                    </div>
                  ) : (
                    filteredLogs.map((log) => (
                      <div 
                        key={log._id} 
                        id={`log-${log._id}`} 
                        onClick={() => setSelectedLog(log)}
                        className={`group bg-card border rounded-2xl p-5 cursor-pointer transition-all active:scale-99 shadow-2xs flex flex-col justify-between space-y-4 hover:bg-foreground/[0.01] ${
                          log._id === highlightId 
                            ? "border-primary bg-primary/[0.02] ring-2 ring-primary/20 scale-[1.01] shadow-md" 
                            : "border-border hover:border-border-strong"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-foreground">
                              {new Date(log.date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                            </p>
                            <p className="text-[10px] font-semibold text-foreground-muted mt-0.5">Reported by: {log.user?.name || "Auditor"}</p>
                          </div>
                          {log.proofImage && (
                            <img src={log.proofImage} alt="proof" className="w-10 h-10 rounded-xl object-cover border border-border/80 shrink-0" />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          {log.materials?.slice(0, 2).map((m, i) => (
                            <div key={m.materialName} className="flex items-center justify-between text-[11px] bg-foreground/[0.02] border border-border/40 rounded-xl px-3 py-1.5 font-medium">
                              <span className="font-semibold text-foreground truncate max-w-[120px]">{m.materialName}</span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-foreground-muted">{m.usedQuantity} {m.unit}</span>
                              </div>
                            </div>
                          ))}
                          {(log.materials?.length || 0) > 2 && (
                            <p className="text-[10px] text-foreground-muted text-center font-bold italic pt-0.5">+{log.materials.length - 2} more materials monitored</p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-border/60">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">Daily cargo cost</span>
                          <span className="font-mono font-bold text-primary text-xs bg-primary/5 px-2.5 py-0.5 rounded-full border border-primary/10">
                            {fmt(log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── FORM (hidden for clients) ── */}
        {!isClient && (
          <div className="space-y-6">
            <Card className="border-border rounded-2xl overflow-hidden shadow-2xs">
              <div className="px-6 py-4 border-b border-border/60 bg-foreground/[0.01] select-none">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground-muted">Commit Field Activity</h3>
              </div>
              <div className="p-6 space-y-6">
                {/* Project selector (only when standalone) */}
                {!projectId && (
                  <div>
                    <FieldLabel>Select Project workspace</FieldLabel>
                    <select className={inputCls} onChange={handleProjectSelect} value={selectedProject?._id || ""}>
                      <option value="">— Choose workspace —</option>
                      {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
                    </select>
                  </div>
                )}

                {selectedProject && (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Date + cost summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <FieldLabel><Calendar className="inline shrink-0 mr-1.5" size={11} />Timestamp</FieldLabel>
                        <input type="datetime-local" className={inputCls} value={logDate} onChange={(e) => setLogDate(e.target.value)} required />
                      </div>
                      <div className="flex flex-col justify-end">
                        <div className="flex items-center justify-between px-3 py-2 bg-primary/5 border border-primary/20 rounded-xl">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-primary">Daily Aggregate</span>
                          <span className="font-mono font-bold text-primary text-xs">{fmt(totalCost)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Remarks */}
                    <Input
                      label="Commit Summary / Remarks"
                      type="text"
                      placeholder="State major updates: e.g. excavation completed"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />

                    {/* Materials Pick List */}
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap sm:items-center justify-between gap-3 select-none pb-2 border-b border-border">
                        <div className="flex items-center gap-1.5">
                          <ListTodo size={12} className="text-primary" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Asset checklist</span>
                        </div>

                        {selectedProject && (
                          <select
                            className="px-2.5 py-1 bg-foreground/[0.03] border border-border/80 rounded-lg text-[10px] font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer hover:bg-foreground/[0.05]"
                            onChange={(e) => {
                              if (e.target.value) onPickMaterial(e.target.value);
                              e.target.value = "";
                            }}
                          >
                            <option value="">+ Add stock balance</option>
                            {availableToPick.map(m => (
                              <option key={m._id} value={m._id}>{m.name} (Avail: {m.allocated - m.used} {m.unit})</option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                        {materialEntries.length === 0 ? (
                          <div className="py-8 text-center rounded-xl border border-dashed border-border/80 bg-foreground/[0.01]">
                            <p className="text-xs text-foreground-muted font-semibold">No materials logged. Select one above.</p>
                          </div>
                        ) : (
                          materialEntries.map((m, idx) => (
                            <div key={m._uid} className="bg-foreground/[0.01] border border-border p-4 rounded-xl relative group space-y-3 shadow-2xs">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-bold text-foreground">{m.materialName}</p>
                                <button type="button" onClick={() => removeMat(idx)} className="text-rose-400 p-1 hover:bg-rose-500/10 rounded-md transition-colors">
                                  <Trash2 size={12} />
                                </button>
                              </div>

                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                  <FieldLabel>Units Logged</FieldLabel>
                                  <div className="relative">
                                    <input
                                      type="number"
                                      className={`${inputCls} !py-1.5 !px-2.5 font-bold font-mono text-emerald-500 bg-emerald-500/5`}
                                      placeholder="0.00"
                                      value={m.usedQuantity === 0 ? "" : m.usedQuantity}
                                      onChange={(e) => updateMat(idx, "usedQuantity", e.target.value)}
                                      required
                                    />
                                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-foreground-muted uppercase">{m.unit}</span>
                                  </div>
                                </div>
                                <div>
                                  <FieldLabel>Remaining Reserves</FieldLabel>
                                  <div className={`px-2.5 py-1.5 border rounded-xl text-xs font-bold font-mono h-[30px] flex items-center ${m.leftQuantity < 10 ? 'text-rose-500 border-rose-500/20 bg-rose-500/5' : 'text-foreground-muted border-border/80 bg-card'}`}>
                                    {m.leftQuantity} {m.unit}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Image Capture Proof */}
                    <div className="space-y-2">
                      <FieldLabel><Camera className="inline shrink-0 mr-1.5" size={11} />Field Photo proof</FieldLabel>
                      <label
                        htmlFor="proof-upload"
                        className="flex flex-col items-center justify-center gap-3.5 py-8 border border-dashed border-border/80 bg-foreground/[0.015] rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all select-none"
                      >
                        <input type="file" id="proof-upload" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
                        {proofImage ? (
                          <img src={proofImage} alt="proof" className="max-h-36 rounded-xl object-cover shadow-2xs" />
                        ) : (
                          <>
                            <div className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-foreground-muted shadow-2xs">
                              <Camera size={16} />
                            </div>
                            <p className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Capture photo or attach proof</p>
                          </>
                        )}
                      </label>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      disabled={loading}
                      className="w-full py-3.5 text-xs font-bold rounded-xl shadow-md shadow-primary/15 flex items-center justify-center gap-1.5 active:scale-95"
                    >
                      {loading ? "Recording daily transactions..." : "Save Daily Commit Log"}
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* ── LOG DETAIL MODAL ── */}
      {selectedLog && (
        <LogModal
          log={selectedLog}
          project={selectedProject}
          user={user}
          fmt={fmt}
          onClose={() => setSelectedLog(null)}
          onFeedbackSuccess={() => fetchLogs(selectedProject._id)}
        />
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════
   LOG DETAIL MODAL
═══════════════════════════════════════════ */
const LogModal = ({ log, project, user, fmt, onClose, onFeedbackSuccess }) => {
  const isClient = Array.isArray(project?.clients)
    ? project.clients.some(c => (c?._id || c) === user?._id)
    : (project?.client?._id || project?.client) === user?._id;
  const total = log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-300">
      <div className="bg-card border border-border rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-400">
        {/* modal header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-border/60 bg-foreground/[0.01] shrink-0 select-none">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-1">Commit audit details</p>
            <p className="text-sm font-bold text-foreground">
              {new Date(log.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
            <p className="text-[10px] font-bold text-foreground-muted font-mono mt-0.5">
              {new Date(log.date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              {" · "}Logged by: {log.user?.name || "Auditor"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-colors border border-transparent hover:border-border/50"
          >
            <X size={15} />
          </button>
        </div>

        {/* modal body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {/* Remarks */}
          {log.notes && (
            <div className="flex gap-2.5 items-start bg-foreground/[0.01] border border-border p-3.5 rounded-xl">
              <Info size={13} className="text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-foreground-muted italic leading-relaxed">
                "{log.notes}"
              </p>
            </div>
          )}

          {/* Feedback display */}
          {(log.feedback || log.rating) && (
            <div className="p-3.5 bg-amber-500/5 border border-amber-500/10 rounded-xl space-y-2 select-none">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                  <Star size={10} className="fill-amber-500" /> Client assessment evaluation
                </p>
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    /* static stars — index key is intentional */
                    <Star key={i} size={11} className={i < log.rating ? "text-amber-500 fill-amber-500" : "text-foreground-muted/30"} />
                  ))}
                </div>
              </div>
              <p className="text-xs text-foreground-muted italic leading-relaxed">"{log.feedback || "Standard validation clearance."}"</p>
            </div>
          )}

          {/* Feedback form (client only, if no feedback yet) */}
          {isClient && !log.feedback && (
            <ClientFeedback type="log" id={log._id} onSuccess={onFeedbackSuccess} />
          )}

          {/* Material table */}
          <div className="space-y-2 select-none">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Asset allocations</p>
            <div className="border border-border rounded-xl overflow-hidden shadow-2xs">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-foreground/[0.01] border-b border-border">
                    {["Material Name", "Units Logged", "Unit Price", "Cost Total"].map((h) => (
                      <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-foreground-muted text-left last:text-right">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {log.materials?.map((m, i) => (
                    <tr key={m.materialName} className="hover:bg-foreground/[0.005] transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground">{m.materialName}</td>
                      <td className="px-4 py-3 font-bold font-mono text-emerald-500">{m.usedQuantity} <span className="text-[10px] text-foreground-muted font-normal uppercase">{m.unit}</span></td>
                      <td className="px-4 py-3 font-semibold text-foreground-muted font-mono">{fmt(m.unitPrice)}</td>
                      <td className="px-4 py-3 font-bold font-mono text-primary text-right">{fmt(m.cost)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-primary/5 border-t border-primary/20">
                    <td colSpan="3" className="px-4 py-3.5 text-right text-[10px] font-bold uppercase tracking-wider text-primary">Daily cost total</td>
                    <td className="px-4 py-3.5 text-right font-bold font-mono text-primary text-sm">{fmt(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Proof image */}
          {log.proofImage && (
            <div className="space-y-2 select-none">
              <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Field photostream proof</p>
              <div className="rounded-2xl overflow-hidden border border-border shadow-2xs">
                <img src={log.proofImage} alt="proof" className="w-full h-auto max-h-[320px] object-cover" />
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-border bg-foreground/[0.01] shrink-0">
          <Button
            onClick={onClose}
            variant="secondary"
            className="w-full py-2.5 text-xs font-bold rounded-xl shadow-2xs active:scale-99"
          >
            Close detail view
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DailyTracking;
