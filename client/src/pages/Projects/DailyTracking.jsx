import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjects, getDailyLogs, createDailyLog, getMaterialsByProject } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import {
    FaPlus, FaImage, FaCalendarAlt, FaHistory, FaCheckCircle,
    FaTrash, FaListAlt, FaTimes, FaThLarge, FaList,
    FaFilter, FaStar, FaQuoteLeft,
} from "react-icons/fa";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";

/* ─────────────────────────────────────────
   TINY HELPERS
───────────────────────────────────────── */
const fmt = (n) =>
    new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(n);

const inputCls =
    "w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium text-foreground placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm";

const FieldLabel = ({ children }) => (
    <p className="text-[11px] font-medium text-foreground-muted mb-1.5 flex items-center gap-1.5">{children}</p>
);

/* ─────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────── */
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
            setError(`${mat.name} is already in the list.`);
            return;
        }

        const avail = (mat.allocated || 0) - (mat.used || 0);
        setMatEntries(prev => [...prev, {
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
        if (!selectedProject) { setError("Please select a project first."); return; }
        if (!proofImage) { setError("Proof image is required."); return; }
        if (!materialEntries.length) { setError("Add at least one material entry."); return; }

        // Validation
        const invalid = materialEntries.find(m => m.leftQuantity < 0);
        if (invalid) { setError(`Usage for ${invalid.materialName} exceeds available stock.`); return; }

        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await createDailyLog(token, { projectId: selectedProject._id, date: logDate, materials: materialEntries, proofImage, notes });
            if (res?.success) {
                setSuccess("Daily log saved successfully.");
                setProofImage(""); setNotes("");
                await fetchLogs(selectedProject._id);
                const materialRes = await getMaterialsByProject(token, selectedProject._id);
                const fetchedMaterials = materialRes.data || (Array.isArray(materialRes) ? materialRes : []);
                setAvailableToPick(fetchedMaterials);
                setMatEntries([]);
            } else { setError(res?.message || "Failed to save log."); }
        } catch { setError("An error occurred while saving."); }
        finally { setLoading(false); }
    };

    const totalCost = materialEntries.reduce((s, m) => s + (m.cost || 0), 0);
    const isProjectClient = (selectedProject?.clients || []).some(c => (c?._id || c) === user?._id);

    /* ── filtered logs ── */
    const filteredLogs = logs.filter((log) => {
        if (!filterDate || !log.date) return true;
        const d = new Date(log.date);
        const ls = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return ls === filterDate;
    });

    return (
        <div className="max-w-7xl mx-auto py-4 animate-in fade-in duration-600 page-container">
            {!projectId && <Breadcrumbs />}

            {/* ── PAGE HEADER ── */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-border/50">
                <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-primary mb-1.5 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        {isClient ? "Monitoring" : "Field Operations"}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-none">
                        {isClient ? "Project Monitor" : "Daily Tracking"}
                    </h1>
                </div>
                <p className="text-sm text-foreground-muted max-w-sm sm:text-right">
                    {isClient ? "Visual audit of site progress and material usage" : "Log daily material usage and site progress photos"}
                </p>
            </div>

            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {success && <SuccessNotification message={success} onClose={() => setSuccess("")} />}
            {loading && <Loading message="Processing…" />}

            <div className={`grid grid-cols-1 ${isClient ? "" : "lg:grid-cols-[400px_1fr] items-start"} gap-8`}>

                {/* ── FORM (hidden for clients) ── */}
                {!isClient && (
                    <div className="space-y-6 order-1 lg:order-2">
                        <div className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-sm">
                            <div className="px-6 py-4 border-b border-border/50 bg-foreground/[0.015]">
                                <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Log Entry</p>
                            </div>
                            <div className="p-6 space-y-7">
                                {/* Project selector (only when standalone) */}
                                {!projectId && (
                                    <div>
                                        <FieldLabel>Select Project</FieldLabel>
                                        <select className={inputCls} onChange={handleProjectSelect} value={selectedProject?._id || ""}>
                                            <option value="">— Choose a Project —</option>
                                            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
                                        </select>
                                    </div>
                                )}

                                {selectedProject && (
                                    <form onSubmit={handleSubmit} className="space-y-7">

                                        {/* Date + cost */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <FieldLabel><FaCalendarAlt className="inline mr-1.5" />Log Date & Time</FieldLabel>
                                                <input type="datetime-local" className={inputCls} value={logDate} onChange={(e) => setLogDate(e.target.value)} required />
                                            </div>
                                            <div className="flex flex-col justify-end">
                                                <div className="flex items-center justify-between px-4 py-3 bg-primary/[0.03] border border-primary/15 rounded-xl">
                                                    <span className="text-[11px] font-medium uppercase tracking-wide text-primary/70">Est. Cost Today</span>
                                                    <span className="font-mono font-bold text-primary">{fmt(totalCost)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Notes */}
                                        <div>
                                            <FieldLabel>Remarks / Notes</FieldLabel>
                                            <input type="text" className={inputCls} placeholder="e.g. Concrete poured on Site B" value={notes} onChange={(e) => setNotes(e.target.value)} />
                                        </div>

                                        {/* Materials */}
                                        <div>
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-primary text-xs"><FaListAlt /></span>
                                                    <FieldLabel>Materials Used Today</FieldLabel>
                                                </div>

                                                {!isClient && selectedProject && (
                                                    <div className="flex items-center gap-2">
                                                        <select
                                                            className="px-3 py-2 bg-card border border-border/60 rounded-xl text-xs font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm"
                                                            onChange={(e) => {
                                                                if (e.target.value) onPickMaterial(e.target.value);
                                                                e.target.value = "";
                                                            }}
                                                        >
                                                            <option value="">+ Add Material from Stock</option>
                                                            {availableToPick.map(m => (
                                                                <option key={m._id} value={m._id}>{m.name} (Stock: {m.allocated - m.used} {m.unit})</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-3">
                                                {materialEntries.length === 0 ? (
                                                    <div className="py-10 text-center rounded-xl border border-dashed border-border/60 bg-foreground/[0.01]">
                                                        <p className="text-sm text-foreground-muted">No materials yet. Add one above.</p>
                                                    </div>
                                                ) : (
                                                    materialEntries.map((m, idx) => (
                                                        <div key={idx} className="flex flex-col md:flex-row gap-6 md:items-end bg-card border border-border/60 p-5 rounded-2xl relative group hover:border-border transition-all shadow-sm">
                                                            <div className="flex-1 space-y-4">
                                                                <div className="flex items-center justify-between">
                                                                    <p className="text-sm font-semibold text-foreground tracking-tight">{m.materialName}</p>
                                                                    <button type="button" onClick={() => removeMat(idx)} className="text-rose-400 opacity-0 group-hover:opacity-100 transition-all p-1.5 hover:bg-rose-500/10 rounded-md">
                                                                        <FaTrash size={12} />
                                                                    </button>
                                                                </div>

                                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                                    <div>
                                                                        <FieldLabel>Usage Quantity</FieldLabel>
                                                                        <div className="relative">
                                                                            <input
                                                                                type="number"
                                                                                className={`${inputCls} !py-2 !px-3 font-semibold text-emerald-500 bg-emerald-500/5`}
                                                                                placeholder="0.00"
                                                                                value={m.usedQuantity === 0 ? "" : m.usedQuantity}
                                                                                onChange={(e) => updateMat(idx, "usedQuantity", e.target.value)}
                                                                                required
                                                                            />
                                                                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-foreground-muted pointer-events-none">{m.unit}</span>
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <FieldLabel>Unit Rate</FieldLabel>
                                                                        <div className="px-3 py-2 bg-foreground/5 border border-border/60 rounded-xl text-sm font-medium text-foreground-muted h-[38px] flex items-center">
                                                                            {fmt(m.unitPrice)}
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <FieldLabel>Sub-Total</FieldLabel>
                                                                        <div className="px-3 py-2 bg-primary/5 border border-primary/20 rounded-xl text-sm font-bold text-primary h-[38px] flex items-center shadow-sm">
                                                                            {fmt(m.cost)}
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <FieldLabel>Stock Left</FieldLabel>
                                                                        <div className={`px-3 py-2 border rounded-xl text-sm font-semibold h-[38px] flex items-center ${m.leftQuantity < 10 ? 'text-rose-500 border-rose-500/30 bg-rose-500/5' : 'text-foreground-muted border-border/60 bg-card'}`}>
                                                                            {m.leftQuantity} {m.unit}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>

                                        {/* Image upload */}
                                        <div>
                                            <FieldLabel><FaImage className="inline mr-1.5" />Site Proof Photo</FieldLabel>
                                            <label
                                                htmlFor="proof-upload"
                                                className="flex flex-col items-center justify-center gap-3 py-10 border border-dashed border-border/60 bg-foreground/[0.015] rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all"
                                            >
                                                <input type="file" id="proof-upload" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
                                                {proofImage ? (
                                                    <img src={proofImage} alt="proof" className="max-h-40 rounded-lg object-cover shadow-sm" />
                                                ) : (
                                                    <>
                                                        <div className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground-muted shadow-sm">
                                                            <FaImage size={16} />
                                                        </div>
                                                        <p className="text-sm font-medium text-foreground-muted">Click to capture or select site photo</p>
                                                    </>
                                                )}
                                            </label>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-full py-3.5 bg-primary text-foreground rounded-xl font-semibold text-sm shadow-md hover:opacity-90 disabled:opacity-50 transition-all flex justify-center items-center gap-2"
                                        >
                                            {loading ? "Saving…" : <><FaCheckCircle /> Save Daily Log</>}
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ── LOG HISTORY ── */}
                <div className={`bg-card border border-border/60 rounded-2xl overflow-hidden flex flex-col shadow-sm order-2 lg:order-1 ${!isClient && "sticky top-6 max-h-[calc(100vh-2rem)]"}`}>
                    <div className="px-6 py-4 border-b border-border/50 bg-foreground/[0.015] flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2">
                            <FaHistory className="text-primary text-sm opacity-80" />
                            <p className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Log History</p>
                        </div>
                        {/* View toggle */}
                        {selectedProject && logs.length > 0 && (
                            <div className="flex bg-foreground/5 border border-border p-0.5 rounded-lg">
                                {[{ id: "card", icon: <FaThLarge /> }, { id: "list", icon: <FaList /> }].map(({ id, icon }) => (
                                    <button
                                        key={id}
                                        onClick={() => setViewMode(id)}
                                        className={`p-1.5 rounded-md transition-all ${viewMode === id ? "bg-primary text-foreground shadow-sm" : "text-foreground-muted hover:text-foreground"}`}
                                    >
                                        {icon}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-5 flex-1 min-h-[400px] overflow-y-auto">
                        {!selectedProject ? (
                            <div className="flex flex-col items-center justify-center h-full gap-3 py-16">
                                <div className="w-12 h-12 rounded-full bg-foreground/5 flex items-center justify-center text-foreground-muted shadow-sm mb-2">
                                    <FaListAlt size={20} />
                                </div>
                                <p className="text-sm font-medium text-foreground-muted">Select a project to view logs</p>
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full gap-3 py-16">
                                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-sm mb-2">
                                    <FaCheckCircle size={20} />
                                </div>
                                <p className="text-sm font-medium text-foreground-muted">No logs recorded yet</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <FaFilter className="text-primary/60 text-xs" />
                                    <div className="relative flex-1">
                                        <input
                                            type="date"
                                            className="w-full px-3 py-2 text-sm font-medium bg-card border border-border/60 shadow-sm rounded-lg focus:outline-none focus:border-primary/50 text-foreground-muted transition-all"
                                            value={filterDate}
                                            onChange={(e) => setFilterDate(e.target.value)}
                                        />
                                        {filterDate && (
                                            <button onClick={() => setFilterDate("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground">
                                                <FaTimes size={12} />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                                    {filteredLogs.length === 0 ? (
                                        <div className="text-center py-10 opacity-40">
                                            <p className="text-xs font-bold uppercase tracking-widest">No logs for this date</p>
                                        </div>
                                    ) : (
                                        filteredLogs.map((log) =>
                                            viewMode === "card" ? (
                                                <div key={log._id} id={`log-${log._id}`} className={log._id === highlightId ? "border-2 border-primary bg-primary/5 rounded-xl transition-all shadow-lg" : ""}>
                                                    <LogCard log={log} onClick={() => setSelectedLog(log)} fmt={fmt} index={filteredLogs.indexOf(log)} />
                                                </div>
                                            ) : (
                                                <div key={log._id} id={`log-${log._id}`} className={log._id === highlightId ? "border-2 border-primary bg-primary/5 rounded-xl transition-all shadow-lg" : ""}>
                                                    <LogRow log={log} onClick={() => setSelectedLog(log)} fmt={fmt} index={filteredLogs.indexOf(log)} />
                                                </div>
                                            )
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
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
   LOG CARD (card view)
═══════════════════════════════════════════ */
const LogCard = ({ log, onClick, fmt, index }) => (
    <div
        onClick={onClick}
        className="group bg-card border border-border/60 shadow-sm rounded-xl p-5 cursor-pointer hover:border-primary/30 hover:shadow-md transition-all animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both"
        style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
    >
        <div className="flex items-start justify-between mb-4">
            <div>
                <p className="text-sm font-bold text-foreground">
                    {new Date(log.date).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                </p>
                <p className="text-[11px] font-medium text-foreground-muted mt-1">By {log.user?.name || "Member"}</p>
            </div>
            {log.proofImage && (
                <img src={log.proofImage} alt="proof" className="w-12 h-12 rounded-lg object-cover border border-border/50 shadow-sm" />
            )}
        </div>
        <div className="space-y-2">
            {log.materials?.slice(0, 2).map((m, i) => (
                <div key={i} className="flex items-center justify-between text-xs bg-foreground/[0.02] border border-border/50 rounded-lg px-3 py-2">
                    <span className="font-medium text-foreground truncate max-w-[120px]">{m.materialName}</span>
                    <div className="flex items-center gap-3 shrink-0">
                        <span className="text-foreground-muted font-mono">{m.usedQuantity} <span className="text-[10px] uppercase">{m.unit}</span></span>
                        <span className="text-primary font-bold font-mono">{fmt(m.cost)}</span>
                    </div>
                </div>
            ))}
            {(log.materials?.length || 0) > 2 && (
                <p className="text-[11px] text-foreground-muted text-center italic mt-1">+{log.materials.length - 2} more materials</p>
            )}
        </div>
        <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/50">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">Daily Total</span>
            <span className="font-mono font-bold text-primary text-sm bg-primary/5 px-2 py-0.5 rounded-md">
                {fmt(log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0)}
            </span>
        </div>
    </div>
);

/* ═══════════════════════════════════════════
   LOG ROW (list view)
═══════════════════════════════════════════ */
const LogRow = ({ log, onClick, fmt, index }) => {
    const d = new Date(log.date);
    return (
        <div
            onClick={onClick}
            className="group flex items-center gap-4 bg-card border border-border/60 shadow-sm rounded-xl px-4 py-3 cursor-pointer hover:border-primary/30 hover:shadow-md transition-all animate-in fade-in slide-in-from-right-2 duration-500 fill-mode-both"
            style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
        >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex flex-col items-center justify-center text-primary shrink-0 shadow-sm border border-primary/10">
                <span className="text-sm font-bold leading-none">{d.getDate()}</span>
                <span className="text-[9px] font-semibold uppercase">{d.toLocaleString("default", { month: "short" })}</span>
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                    {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                <p className="text-[11px] text-foreground-muted font-medium mt-0.5">By {log.user?.name || "Member"}</p>
            </div>
            <div className="text-right shrink-0">
                <p className="font-mono font-bold text-primary text-sm">
                    {fmt(log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0)}
                </p>
                <p className="text-[11px] text-foreground-muted font-medium">{log.materials?.length || 0} items</p>
            </div>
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
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-card border border-border/60 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-500">

                {/* modal header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-border/50 bg-foreground/[0.015] shrink-0">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary mb-1">Log Details</p>
                        <p className="text-lg font-bold text-foreground">
                            {new Date(log.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                        </p>
                        <p className="text-xs text-foreground-muted font-mono mt-0.5">
                            {new Date(log.date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                            {" · "}By {log.user?.name || "Member"}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-colors border border-transparent hover:border-border/50"
                    >
                        <FaTimes size={16} />
                    </button>
                </div>

                {/* modal body */}
                <div className="overflow-y-auto flex-1 p-6 space-y-6">

                    {/* Remarks */}
                    {log.notes && (
                        <div className="px-4 py-3 bg-foreground/5 border border-border rounded-xl text-sm text-foreground-muted italic">
                            "{log.notes}"
                        </div>
                    )}

                    {/* Feedback display */}
                    {(log.feedback || log.rating) && (
                        <div className="p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl space-y-2">
                            <div className="flex items-center justify-between">
                                <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 flex items-center gap-1.5">
                                    <FaStar size={10} /> Client Evaluation
                                </p>
                                <div className="flex gap-1">
                                    {[...Array(5)].map((_, i) => (
                                        <FaStar key={i} size={11} className={i < log.rating ? "text-amber-400" : "text-foreground-muted/30"} />
                                    ))}
                                </div>
                            </div>
                            <p className="text-sm text-foreground-muted italic">"{log.feedback || "Standard approval."}"</p>
                        </div>
                    )}

                    {/* Feedback form (client only, if no feedback yet) */}
                    {isClient && !log.feedback && (
                        <ClientFeedback type="log" id={log._id} onSuccess={onFeedbackSuccess} />
                    )}

                    {/* Material table */}
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-muted mb-3">Material Breakdown</p>
                        <div className="border border-border/60 rounded-xl overflow-hidden shadow-sm">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-foreground/[0.02] border-b border-border/50">
                                        {["Material", "Used", "Unit Price", "Cost"].map((h) => (
                                            <th key={h} className="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-muted text-left last:text-right">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/40">
                                    {log.materials?.map((m, i) => (
                                        <tr key={i} className="hover:bg-foreground/[0.01] transition-colors">
                                            <td className="px-5 py-3 font-medium">{m.materialName}</td>
                                            <td className="px-5 py-3 font-mono text-emerald-500 font-medium">{m.usedQuantity} <span className="text-[10px] text-foreground-muted uppercase">{m.unit}</span></td>
                                            <td className="px-5 py-3 font-mono text-foreground-muted text-xs">{fmt(m.unitPrice)}</td>
                                            <td className="px-5 py-3 font-mono font-bold text-primary text-right">{fmt(m.cost)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="bg-primary/[0.02] border-t border-primary/20">
                                        <td colSpan="3" className="px-5 py-4 text-right text-[11px] font-semibold uppercase tracking-wider text-primary">Daily Total</td>
                                        <td className="px-5 py-4 text-right font-mono font-bold text-primary text-base">{fmt(total)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Proof image */}
                    {log.proofImage && (
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-muted mb-3 flex items-center gap-2">
                                <FaImage className="text-primary opacity-80" size={12} /> Site Photo
                            </p>
                            <div className="rounded-xl overflow-hidden border border-border/60 shadow-sm">
                                <img src={log.proofImage} alt="proof" className="w-full h-auto max-h-[45vh] object-cover" />
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 border-t border-border/50 bg-foreground/[0.015] shrink-0">
                    <button
                        onClick={onClose}
                        className="w-full py-3 bg-card border border-border/60 text-foreground rounded-xl font-semibold text-sm hover:bg-foreground/5 hover:border-border transition-all active:scale-[0.99] shadow-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DailyTracking;