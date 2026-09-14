import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  createPermit,
  getPermits,
  uploadPlan,
  submitPermit,
  reviewPermit,
  deletePlan,
} from "../../../services/lifecycleService.js";
import {
  Upload,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  Building2,
  Clock,
  FileText,
  CheckCircle2,
  X as XIcon,
  Loader2,
  ExternalLink,
  Send,
  BadgeCheck,
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const PLAN_TYPES = [
  { key: "Architectural", label: "Architectural Plan", emoji: "🏛️", desc: "Floor plans, elevations, sections" },
  { key: "Structural", label: "Structural Plan", emoji: "🏗️", desc: "Column, beam & foundation drawings" },
  { key: "Electrical", label: "Electrical Plan", emoji: "⚡", desc: "Wiring diagrams & load schedules" },
  { key: "Plumbing", label: "Plumbing Plan", emoji: "🔧", desc: "Water supply & drainage layouts" },
];

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

/* ─── Shared primitives ────────────────────────────────────────────────────── */

const STATUS_CFG = {
  draft: { label: "Draft", icon: <FileText size={11} />, cls: "text-foreground-muted bg-foreground/5 border-border" },
  submitted: { label: "Submitted", icon: <Clock size={11} className="animate-pulse" />, cls: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800" },
  approved: { label: "Approved", icon: <CheckCircle2 size={11} />, cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800" },
  rejected: { label: "Rejected", icon: <XIcon size={11} />, cls: "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800" },
};

const StatusPill = ({ status }) => {
  const s = STATUS_CFG[status] ?? STATUS_CFG.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border ${s.cls}`}>
      {s.icon}
      {s.label}
    </span>
  );
};

const AlertBanner = ({ type = "error", children }) => {
  const styles = {
    error: "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400",
    success: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400",
    warning: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400",
  };
  const icons = {
    error: <AlertTriangle size={13} className="shrink-0" />,
    success: <CheckCircle2 size={13} className="shrink-0" />,
    warning: <AlertTriangle size={13} className="shrink-0" />,
  };
  return (
    <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium ${styles[type]}`}>
      {icons[type]}<span>{children}</span>
    </div>
  );
};

const FormLabel = ({ children }) => (
  <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted block mb-1.5">{children}</label>
);

const FormInput = ({ className = "", ...props }) => (
  <input
    {...props}
    className={`w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 transition-colors hover:bg-foreground/5 ${className}`}
  />
);

const FormSelect = ({ children, className = "", ...props }) => (
  <select
    {...props}
    className={`w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer transition-colors hover:bg-foreground/5 ${className}`}
  >
    {children}
  </select>
);

/* ─── Main Component ────────────────────────────────────────────────────────── */

export default function DesignPermitModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction, canPerform } = usePermissions();
  const token = localStorage.getItem("token");

  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";
  const canApprove = isCreatorOrManager;
  const canUpload = isCreatorOrManager || role === "engineer" || role === "contractor";

  const [permit, setPermit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reviewForm, setReviewForm] = useState({ permitStatus: "approved", remarks: "", rejectionReason: "" });
  const [showReviewPanel, setShowReviewPanel] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const fetchPermits = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getPermits(token, projectId);
      setPermit(res.data?.[0] || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchPermits(); }, [fetchPermits]);

  const handleUploadPlan = async (planType, file) => {
    if (!verifyAction("upload", project)) return;
    try {
      setUploading(p => ({ ...p, [planType]: true }));
      setError("");
      let currentPermit = permit;
      if (!currentPermit) {
        const res = await createPermit(token, projectId);
        currentPermit = res.data;
        setPermit(currentPermit);
      }
      await uploadPlan(token, currentPermit._id, planType, file);
      setSuccess(`${planType} plan uploaded.`);
      setTimeout(() => setSuccess(""), 2500);
      await fetchPermits();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(p => ({ ...p, [planType]: false }));
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!verifyAction("delete", project)) return;
    try {
      setError("");
      await deletePlan(token, permit._id, planId);
      await fetchPermits();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleSubmitForReview = async () => {
    if (!verifyAction("submit", project)) return;
    try {
      setSubmitting(true);
      setError("");
      await submitPermit(token, permit._id);
      setSuccess("Designs submitted for permit approval.");
      setTimeout(() => setSuccess(""), 3000);
      await fetchPermits();
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async () => {
    if (!verifyAction("approve", project)) return;
    try {
      setReviewing(true);
      setError("");
      await reviewPermit(token, permit._id, reviewForm.permitStatus, reviewForm.remarks, reviewForm.rejectionReason);
      setShowReviewPanel(false);
      await fetchPermits();
    } catch (e) {
      setError(e.message);
    } finally {
      setReviewing(false);
    }
  };

  const getPlan = (planType) => permit?.plans?.find(p => p.planType === planType) || null;
  const uploadedCount = PLAN_TYPES.filter(pt => getPlan(pt.key)).length;

  if (loading) return (
    <div className="flex items-center justify-center h-48">
      <Loader2 size={20} className="animate-spin text-primary/60" />
    </div>
  );

  return (
    <div className="space-y-5">

      {/* ── Module header ────────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="h-[3px] bg-gradient-to-r from-primary via-primary/40 to-transparent" />
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-primary/8 border border-primary/15 flex items-center justify-center text-primary shrink-0">
              <Building2 size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Design & Municipal Blueprint Permit</h2>
              <p className="text-[11px] text-foreground-muted mt-0.5 leading-relaxed max-w-xl">
                Compile architectural, structural, electrical, and plumbing files to request official municipal permits.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide">Plans</p>
              <p className="text-xs font-semibold text-foreground mt-0.5">{uploadedCount}/{PLAN_TYPES.length} uploaded</p>
            </div>
            {permit && (
              <>
                {permit.permitNumber && (
                  <div className="text-right border-l border-border pl-3">
                    <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide">Permit no.</p>
                    <p className="text-xs font-semibold text-primary">{permit.permitNumber}</p>
                  </div>
                )}
                <div className="border-l border-border pl-3">
                  <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide mb-1">Status</p>
                  <StatusPill status={permit.permitStatus} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Alerts ───────────────────────────────────────────────────── */}
      {error && <AlertBanner type="error">{error}</AlertBanner>}
      {success && <AlertBanner type="success">{success}</AlertBanner>}
      {permit?.permitStatus === "rejected" && permit.rejectionReason && (
        <AlertBanner type="warning">
          <span><strong>Rejection reason: </strong>{permit.rejectionReason}</span>
        </AlertBanner>
      )}

      {/* ── Plans table ──────────────────────────────────────────────── */}
      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-[2fr_1fr_2fr_1fr] gap-0 border-b border-border/60 bg-foreground/[0.015] px-5 py-3">
          {["Drawing Type", "Status", "File", "Actions"].map((h, i) => (
            <div key={h} className={`text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted ${i === 3 ? "text-right" : ""}`}>
              {h}
            </div>
          ))}
        </div>

        <div className="divide-y divide-border/40">
          {PLAN_TYPES.map(pt => {
            const plan = getPlan(pt.key);
            const isUp = uploading[pt.key];
            const isApproved = permit?.permitStatus === "approved";

            return (
              <div key={pt.key} className="grid grid-cols-[2fr_1fr_2fr_1fr] gap-0 px-5 py-3.5 items-center hover:bg-foreground/[0.01] transition-colors group">

                {/* Plan type */}
                <div className="flex items-center gap-3">
                  <span className="text-base leading-none">{pt.emoji}</span>
                  <div>
                    <p className="text-xs font-medium text-foreground">{pt.label}</p>
                    <p className="text-[11px] text-foreground-muted mt-0.5">{pt.desc}</p>
                  </div>
                </div>

                {/* Upload status */}
                <div>
                  {plan
                    ? <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800">
                      <CheckCircle2 size={11} /> Uploaded
                    </span>
                    : <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted/60 px-2.5 py-1 rounded-md border border-border/50 bg-foreground/[0.02]">
                      <Clock size={10} className="opacity-40" /> Missing
                    </span>
                  }
                </div>

                {/* File */}
                <div className="min-w-0">
                  {plan ? (
                    <div className="flex items-center gap-2 min-w-0">
                      <a
                        href={`${BACKEND_HOST}${plan.fileUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-primary text-[11px] font-medium hover:underline max-w-[180px] truncate"
                        title={plan.fileName || plan.planType}
                      >
                        <FileText size={12} className="shrink-0" />
                        <span className="truncate">{plan.fileName || plan.planType}</span>
                        <ExternalLink size={10} className="shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
                      </a>
                      {plan.version && (
                        <span className="text-[10px] font-medium text-foreground-muted bg-foreground/5 px-1.5 py-0.5 rounded border border-border/50 shrink-0">
                          v{plan.version}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-foreground-muted/30 italic">—</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2">
                  {plan && (canUpload || canPerform("delete", project)) && !isApproved && (
                    <button
                      onClick={() => handleDeletePlan(plan._id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-foreground-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-150 cursor-pointer active:scale-90"
                      title="Remove plan"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                  {(canUpload || canPerform("upload", project)) && !isApproved && (
                    <label className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-lg border cursor-pointer transition-all active:scale-95 ${isUp
                        ? "opacity-50 pointer-events-none bg-foreground/5 border-border text-foreground-muted"
                        : "bg-foreground/[0.03] border-border hover:bg-foreground/8 text-foreground"
                      }`}>
                      {isUp ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />}
                      {plan ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        disabled={isUp}
                        onChange={e => { const f = e.target.files[0]; if (f) handleUploadPlan(pt.key, f); }}
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Action row ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2.5">
        {canUpload && permit && ["draft", "rejected"].includes(permit.permitStatus) && permit.plans?.length > 0 && (
          <button
            onClick={handleSubmitForReview}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            {submitting ? "Submitting…" : "Submit for Permit Review"}
          </button>
        )}
        {canApprove && permit?.permitStatus === "submitted" && !showReviewPanel && (
          <button
            onClick={() => setShowReviewPanel(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-foreground/5 text-foreground transition-all cursor-pointer active:scale-95"
          >
            <BadgeCheck size={12} />
            Review & Certify
          </button>
        )}
      </div>

      {/* ── Inline review panel ──────────────────────────────────────── */}
      {showReviewPanel && canApprove && (
        <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BadgeCheck size={14} className="text-primary" />
            <h3 className="text-xs font-semibold text-primary">Naksa Pass Evaluation</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FormLabel>Decision</FormLabel>
              <FormSelect value={reviewForm.permitStatus} onChange={e => setReviewForm(p => ({ ...p, permitStatus: e.target.value }))}>
                <option value="approved">Approve & Issue License</option>
                <option value="rejected">Reject & Request Revisions</option>
              </FormSelect>
            </div>
            <div>
              <FormLabel>Audit Remarks</FormLabel>
              <FormInput
                type="text"
                value={reviewForm.remarks}
                onChange={e => setReviewForm(p => ({ ...p, remarks: e.target.value }))}
                placeholder="Optional review notes…"
              />
            </div>
            {reviewForm.permitStatus === "rejected" && (
              <div className="sm:col-span-2">
                <FormLabel>Rejection Reason *</FormLabel>
                <FormInput
                  type="text"
                  required
                  value={reviewForm.rejectionReason}
                  onChange={e => setReviewForm(p => ({ ...p, rejectionReason: e.target.value }))}
                  placeholder="Specify required corrections…"
                  className="border-red-200 focus:border-red-400 dark:border-red-800"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              disabled={reviewing}
              onClick={handleReview}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
            >
              {reviewing ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle2 size={11} />}
              {reviewing ? "Submitting…" : "Submit Decision"}
            </button>
            <button
              onClick={() => setShowReviewPanel(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-foreground/5 text-foreground transition-all cursor-pointer active:scale-95"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

    </div>
  );
}