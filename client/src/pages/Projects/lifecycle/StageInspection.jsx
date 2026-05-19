import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  createInspection,
  getInspections,
  approveInspection,
} from "../../../services/lifecycleService.js";
import { FaCamera, FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaLock } from "react-icons/fa";

const STAGES = [
  { key: "Foundation", icon: "🧱", desc: "Check excavation depth, footing size, PCC/RCC foundations" },
  { key: "Plinth",     icon: "📐", desc: "Verify plinth beam, DPC, backfill quality" },
  { key: "Roof",       icon: "🏠", desc: "Inspect RCC slab, beam sizes, waterproofing" },
  { key: "Final",      icon: "🏗️", desc: "Complete finishing, safety & compliance sign-off" },
];

const STATUS_CONFIG = {
  pending: { label: "Pending",  color: "text-amber-400 bg-amber-400/10 border-amber-400/30",  icon: <FaHourglassHalf /> },
  passed:  { label: "Passed",   color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", icon: <FaCheckCircle /> },
  failed:  { label: "Failed",   color: "text-red-400 bg-red-400/10 border-red-400/30", icon: <FaTimesCircle /> },
};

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

      setSuccess(`${stage} inspection submitted.`);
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
    <div className="flex justify-center items-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider">Stage Inspections</h2>
          <p className="text-foreground-muted text-sm mt-1">
            4 sequential inspection checkpoints — each stage must pass before the next unlocks.
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Stages Passed</p>
          <p className="text-2xl font-black text-primary">{passedCount} <span className="text-foreground-muted text-base">/ 4</span></p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-foreground/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-700"
          style={{ width: `${(passedCount / 4) * 100}%` }}
        />
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}
      {success && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold">{success}</div>}

      {/* Sequential Pipeline Workflow */}
      <div className="space-y-6">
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
                !unlocked ? "opacity-60 bg-foreground/[0.01] border-border" :
                status === "passed" ? "border-emerald-500 bg-emerald-500/[0.005] hover:bg-emerald-500/[0.01]" :
                status === "failed" ? "border-red-500 bg-red-500/[0.005] hover:bg-red-500/[0.01]" :
                "border-primary bg-card"
              } border-t border-r border-b border-border/50`}
            >
              {/* Stage header inside list item */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/40">
                <div className="flex items-center gap-3">
                  <span className="text-xl opacity-80 shrink-0">{stage.icon}</span>
                  <div>
                    <h4 className="font-black text-sm text-foreground flex items-center gap-2">
                      Stage {idx + 1}: {stage.key.replace("_", " ")} Checkpoint
                    </h4>
                    <p className="text-xs text-foreground-muted">{stage.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {!unlocked && <FaLock className="text-foreground-muted/60" size={13} />}
                  <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${sc.color}`}>
                    {sc.icon} {sc.label}
                  </span>
                </div>
              </div>

              {unlocked && (
                <div className="pt-5 space-y-5 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Inspection Date */}
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Inspection Date</label>
                      <input
                        type="date"
                        disabled={!canCreate || status === "passed"}
                        value={form.inspectionDate}
                        onChange={(e) => setForms((p) => ({ ...p, [stage.key]: { ...p[stage.key], inspectionDate: e.target.value } }))}
                        className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                      />
                    </div>

                    {/* Image upload */}
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">
                        Site Photos {ins?.images?.length ? `(${ins.images.length} uploaded)` : ""}
                      </label>
                      {canCreate && status !== "passed" && (
                        <label className="flex items-center gap-2 btn btn-secondary text-xs font-bold px-3 py-2.5 cursor-pointer w-fit rounded-lg">
                          <FaCamera size={12} />
                          {files.length > 0 ? `${files.length} file(s) selected` : "Add Photos"}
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

                  {/* Existing photos */}
                  {ins?.images?.length > 0 && (
                    <div className="flex gap-2 flex-wrap">
                      {ins.images.map((url, i) => (
                        <a key={i} href={`http://localhost:5000${url}`} target="_blank" rel="noopener noreferrer">
                          <img
                            src={`http://localhost:5000${url}`}
                            alt={`${stage.key} ${i + 1}`}
                            className="w-16 h-16 object-cover rounded-lg border border-border hover:border-primary transition-colors"
                          />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Inspection Report */}
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Inspection Findings & Report</label>
                    <textarea
                      disabled={!canCreate || status === "passed"}
                      value={form.report}
                      onChange={(e) => setForms((p) => ({ ...p, [stage.key]: { ...p[stage.key], report: e.target.value } }))}
                      rows={3}
                      placeholder="Describe site conditions, any issues found, compliance status..."
                      className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary resize-none disabled:opacity-50"
                    />
                  </div>

                  {/* Admin remarks */}
                  {ins?.remarks && (
                    <p className="text-xs italic text-foreground-muted border-l-2 border-primary/20 pl-3">
                      Admin Remarks: {ins.remarks}
                    </p>
                  )}

                  {/* Action row */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border/40">
                    {/* Submit inspection — engineer / admin */}
                    {canCreate && status !== "passed" && (
                      <button
                        onClick={() => handleSubmit(stage.key)}
                        disabled={submitting[stage.key]}
                        className="btn btn-primary text-xs font-black px-4 py-2.5 uppercase tracking-widest"
                      >
                        {submitting[stage.key] ? "Submitting..." : ins ? "Update Inspection" : "Submit Inspection"}
                      </button>
                    )}

                    {/* Approve / fail — admin, only when inspection exists and is pending */}
                    {canApprove && ins && status === "pending" && !showApprove[stage.key] && (
                      <button
                        onClick={() => {
                          setShowApprove((p) => ({ ...p, [stage.key]: true }));
                          setApproveData((p) => ({ ...p, [stage.key]: { status: "passed", remarks: "" } }));
                        }}
                        className="btn btn-secondary text-xs font-black px-4 py-2.5 uppercase tracking-widest"
                      >
                        Pass / Fail Stage
                      </button>
                    )}
                  </div>

                  {/* Approval mini-form */}
                  {showApprove[stage.key] && canApprove && (
                    <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Decision</label>
                          <select
                            value={approveData[stage.key]?.status || "passed"}
                            onChange={(e) => setApproveData((p) => ({ ...p, [stage.key]: { ...p[stage.key], status: e.target.value } }))}
                            className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
                          >
                            <option value="passed">Pass ✅</option>
                            <option value="failed">Fail ❌</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Remarks</label>
                          <input
                            type="text"
                            placeholder="Optional remarks..."
                            value={approveData[stage.key]?.remarks || ""}
                            onChange={(e) => setApproveData((p) => ({ ...p, [stage.key]: { ...p[stage.key], remarks: e.target.value } }))}
                            className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(stage.key)}
                          disabled={approving[stage.key]}
                          className="btn btn-primary text-xs font-black px-4 py-2 uppercase tracking-widest"
                        >
                          {approving[stage.key] ? "Saving..." : "Confirm Decision"}
                        </button>
                        <button
                          onClick={() => setShowApprove((p) => ({ ...p, [stage.key]: false }))}
                          className="btn btn-secondary text-xs font-black px-4 py-2 uppercase tracking-widest"
                        >
                          Cancel
                        </button>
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
