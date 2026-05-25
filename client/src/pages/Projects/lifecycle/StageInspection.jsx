import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  createInspection,
  getInspections,
  approveInspection,
} from "../../../services/lifecycleService.js";
import {
  Camera,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Lock,
  Calendar,
  Sparkles,
  Info,
  ChevronRight,
  Eye,
  CheckCircle2,
  FolderOpen
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const STAGES = [
  { key: "Foundation", icon: "🧱", desc: "Check excavation depth, footing size, PCC/RCC foundations" },
  { key: "Plinth",     icon: "📐", desc: "Verify plinth beam, DPC, backfill quality" },
  { key: "Roof",       icon: "🏠", desc: "Inspect RCC slab, beam sizes, waterproofing" },
  { key: "Final",      icon: "🏗️", desc: "Complete finishing, safety & compliance sign-off" },
];

const STATUS_CONFIG = {
  pending: { label: "Pending",  color: "text-amber-500 bg-amber-500/10 border-amber-500/20",  icon: <Clock size={12} className="shrink-0 animate-pulse" /> },
  passed:  { label: "Passed",   color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", icon: <ShieldCheck size={12} className="shrink-0" /> },
  failed:  { label: "Failed",   color: "text-rose-500 bg-rose-500/10 border-rose-500/20", icon: <AlertTriangle size={12} className="shrink-0" /> },
};

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

export default function StageInspection({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";

  // Project Creator / Manager has full approve/reject authority
  const canApprove = isCreatorOrManager;

  // Creator, PM, Engineer, and Contractor can create/submit technical data
  const canCreate = isCreatorOrManager || role === "engineer" || role === "contractor";

  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Per-stage form state
  const [forms, setForms] = useState({});
  const [imageFiles, setImageFiles] = useState({});
  const [submitting, setSubmitting] = useState({});

  // Approval state
  const [approveData, setApproveData] = useState({});
  const [approving, setApproving] = useState({});
  const [showApprove, setShowApprove] = useState({});

  const fetchInspections = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getInspections(token, projectId);
      const data = res.data || [];
      setInspections(data);
      // Pre-fill forms with existing data
      const newForms = {};
      data.forEach((ins) => {
        newForms[ins.stage] = {
          report: ins.report || "",
          inspectionDate: ins.inspectionDate ? ins.inspectionDate.substring(0, 10) : "",
        };
      });
      setForms((prev) => ({ ...prev, ...newForms }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchInspections(); }, [fetchInspections]);

  const getInspection = (stage) => inspections.find((i) => i.stage === stage);

  // A stage is unlocked if the previous stage is passed (or it's Foundation)
  const isUnlocked = (stage) => {
    const idx = STAGES.findIndex((s) => s.key === stage);
    if (idx === 0) return true;
    const prevStage = STAGES[idx - 1].key;
    return getInspection(prevStage)?.status === "passed";
  };

  const handleSubmit = async (stage) => {
    if (!verifyAction("submit", project)) return;
    try {
      setSubmitting((p) => ({ ...p, [stage]: true }));
      setError("");
      const ins = getInspection(stage);
      const form = forms[stage] || {};
      const files = imageFiles[stage] || [];

      const data = {
        projectId,
        stage,
        report: form.report,
        inspectionDate: form.inspectionDate,
      };

      if (ins) {
        // Update existing
        const { updateInspection } = await import("../../../services/lifecycleService.js");
        await updateInspection(token, ins._id, data, files);
      } else {
        await createInspection(token, data, files);
      }

      setSuccess(`${stage} checkpoint audit submitted successfully.`);
      setImageFiles((p) => ({ ...p, [stage]: [] }));
      setTimeout(() => setSuccess(""), 3000);
      await fetchInspections();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting((p) => ({ ...p, [stage]: false }));
    }
  };

  const handleApprove = async (stage) => {
    if (!verifyAction("approve", project)) return;
    const ins = getInspection(stage);
    if (!ins) return;
    try {
      setApproving((p) => ({ ...p, [stage]: true }));
      const ad = approveData[stage] || { status: "passed", remarks: "" };
      await approveInspection(token, ins._id, ad.status, ad.remarks);
      setShowApprove((p) => ({ ...p, [stage]: false }));
      await fetchInspections();
    } catch (e) {
      setError(e.message);
    } finally {
      setApproving((p) => ({ ...p, [stage]: false }));
    }
  };

  const passedCount = STAGES.filter((s) => getInspection(s.key)?.status === "passed").length;

  if (loading) return (
    <div className="flex justify-center items-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Sequential Stage Inspections & Audits
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Verify foundation excavation, plinth beams, roofing structures, and final occupancy parameters. Subsequent structural phases unlock only when earlier milestones pass audit clearance.
            </p>
          </div>
        </div>
        <div className="bg-foreground/[0.02] border border-border px-5 py-3 rounded-xl flex items-center gap-4 shrink-0 shadow-2xs">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Checkpoints Cleared</p>
            <p className="text-sm font-bold text-primary">{passedCount} <span className="text-foreground-muted font-normal">/ 4 Passed</span></p>
          </div>
        </div>
      </div>

      {/* Progress pipeline */}
      <div className="space-y-1.5 select-none">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-foreground-muted px-1">
          <span>Inspection Checklist Progress</span>
          <span>{Math.round((passedCount / 4) * 100)}% Complete</span>
        </div>
        <div className="h-2 bg-foreground/10 rounded-full overflow-hidden shadow-2xs">
          <div
            className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-700"
            style={{ width: `${(passedCount / 4) * 100}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <ShieldCheck size={14} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Sequential Pipeline Workflow List */}
      <div className="space-y-5">
        {STAGES.map((stage, idx) => {
          const ins = getInspection(stage.key);
          const unlocked = isUnlocked(stage.key);
          const status = ins?.status || "pending";
          const sc = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
          const form = forms[stage.key] || { report: "", inspectionDate: "" };
          const files = imageFiles[stage.key] || [];

          return (
            <div
              key={stage.key}
              className={`p-6 border-l-4 rounded-r-2xl transition-all duration-300 ${
                !unlocked 
                  ? "opacity-50 bg-foreground/[0.01] border-border" 
                  : status === "passed" 
                    ? "border-emerald-500 bg-emerald-500/[0.005] hover:bg-emerald-500/[0.01]" 
                    : status === "failed" 
                      ? "border-rose-500 bg-rose-500/[0.005] hover:bg-rose-500/[0.01]" 
                      : "border-primary bg-card shadow-xs"
              } border-t border-r border-b border-border`}
            >
              {/* Stage Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <span className="text-2xl bg-foreground/[0.02] p-1.5 rounded-lg border border-border shrink-0 select-none">{stage.icon}</span>
                  <div>
                    <h4 className="font-bold text-xs text-foreground flex items-center gap-2">
                      Stage {idx + 1}: {stage.key} Checkpoint
                    </h4>
                    <p className="text-[11px] text-foreground-muted mt-0.5">{stage.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-start sm:self-auto">
                  {!unlocked && <Lock className="text-foreground-muted/50 shrink-0" size={13} />}
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.color}`}>
                    {sc.icon}
                    <span className="capitalize">{sc.label}</span>
                  </span>
                </div>
              </div>

              {unlocked && (
                <div className="pt-5 space-y-4 animate-in fade-in duration-300">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Inspection Date */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Inspection Date</label>
                      <input
                        type="date"
                        disabled={!canCreate || status === "passed"}
                        value={form.inspectionDate}
                        onChange={(e) => setForms((p) => ({ ...p, [stage.key]: { ...p[stage.key], inspectionDate: e.target.value } }))}
                        className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors"
                      />
                    </div>

                    {/* Image Upload Input */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">
                        Site Photos {ins?.images?.length ? `(${ins.images.length} uploaded)` : ""}
                      </label>
                      {canCreate && status !== "passed" && (
                        <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all border bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs w-fit`}>
                          <Camera size={12} className="shrink-0" />
                          <span>{files.length > 0 ? `${files.length} Selected` : "Choose Photos"}</span>
                          <input
                            type="file"
                            multiple
                            accept=".jpg,.jpeg,.png"
                            className="hidden"
                            onChange={(e) => setImageFiles((p) => ({ ...p, [stage.key]: Array.from(e.target.files) }))}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  {/* Photostream attachments */}
                  {ins?.images?.length > 0 && (
                    <div className="flex gap-2 flex-wrap pt-1">
                      {ins.images.map((url, i) => (
                        <a key={i} href={`${BACKEND_HOST || ""}${url}`} target="_blank" rel="noopener noreferrer" className="relative group overflow-hidden rounded-xl border border-border hover:border-primary transition-all">
                          <img
                            src={`${BACKEND_HOST || ""}${url}`}
                            alt={`${stage.key} ${i + 1}`}
                            className="w-16 h-16 object-cover transition-transform group-hover:scale-105"
                          />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Findings input */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Inspection Report & Findings</label>
                    <textarea
                      disabled={!canCreate || status === "passed"}
                      value={form.report}
                      onChange={(e) => setForms((p) => ({ ...p, [stage.key]: { ...p[stage.key], report: e.target.value } }))}
                      rows={3}
                      placeholder="State site parameters, concrete slump readings, structural steel alignments, or any compliance failures..."
                      className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors disabled:opacity-50"
                    />
                  </div>

                  {/* Admin remarks */}
                  {ins?.remarks && (
                    <div className="flex gap-2.5 items-start bg-foreground/[0.01] border border-border/80 p-3 rounded-xl">
                      <Info size={13} className="text-primary shrink-0 mt-0.5" />
                      <p className="text-xs italic text-foreground-muted">
                        <strong>Certification Notes:</strong> {ins.remarks}
                      </p>
                    </div>
                  )}

                  {/* Dynamic Action Buttons */}
                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border/60">
                    {/* Submit inspection */}
                    {canCreate && status !== "passed" && (
                      <Button
                        variant="primary"
                        onClick={() => handleSubmit(stage.key)}
                        disabled={submitting[stage.key]}
                        className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
                      >
                        {submitting[stage.key] ? "Submitting Checkpoint..." : ins ? "Update Findings" : "Submit Findings"}
                      </Button>
                    )}

                    {/* Pass / fail actions — admin review */}
                    {canApprove && ins && status === "pending" && !showApprove[stage.key] && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setShowApprove((p) => ({ ...p, [stage.key]: true }));
                          setApproveData((p) => ({ ...p, [stage.key]: { status: "passed", remarks: "" } }));
                        }}
                        className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 animate-pulse"
                      >
                        Certify / Flag Stage
                      </Button>
                    )}
                  </div>

                  {/* Approval mini-form panel */}
                  {showApprove[stage.key] && canApprove && (
                    <div className="bg-primary/5 border border-primary/20 p-4 rounded-xl space-y-3.5 shadow-2xs animate-in fade-in duration-300">
                      <div className="flex gap-2.5 items-center">
                        <Sparkles size={14} className="text-primary shrink-0 animate-pulse" />
                        <h4 className="font-bold text-xs uppercase tracking-wider text-primary">Auditor Verification Options</h4>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Decision Status</label>
                          <select
                            value={approveData[stage.key]?.status || "passed"}
                            onChange={(e) => setApproveData((p) => ({ ...p, [stage.key]: { ...p[stage.key], status: e.target.value } }))}
                            className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer hover:bg-foreground/[0.05]"
                          >
                            <option value="passed">Pass Checkpoint & Unlock Next Stage ✅</option>
                            <option value="failed">Flag Violations & Keep Locked ❌</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Certification Notes</label>
                          <input
                            type="text"
                            placeholder="State clear reasons or directives..."
                            value={approveData[stage.key]?.remarks || ""}
                            onChange={(e) => setApproveData((p) => ({ ...p, [stage.key]: { ...p[stage.key], remarks: e.target.value } }))}
                            className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 hover:bg-foreground/[0.05]"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2.5 pt-1">
                        <Button
                          variant="primary"
                          disabled={approving[stage.key]}
                          onClick={() => handleApprove(stage.key)}
                          className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
                        >
                          {approving[stage.key] ? "Confirming Auditor Action..." : "Confirm Decision"}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setShowApprove((p) => ({ ...p, [stage.key]: false }))}
                          className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
