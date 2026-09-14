import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  uploadLegalDoc,
  getLegalDocs,
  reviewLegalDocs,
  reviewDocumentItem,
} from "../../../services/lifecycleService.js";
import {
  ShieldCheck,
  AlertTriangle,
  Clock,
  Upload,
  Eye,
  Lock,
  FileText,
  CheckSquare,
  Scale,
  CheckCircle2,
  X as XIcon,
  Loader2,
  ExternalLink,
  Check,
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";
import Modal from "../../../components/ui/Modal.jsx";

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

const DOC_TYPES = [
  { key: "Lalpurja", label: "Lalpurja", required: true, desc: "Land Ownership Certificate" },
  { key: "Napi Naksa", label: "Napi Naksa", required: true, desc: "Survey / Cadastral Map" },
  { key: "Land Tax Receipt", label: "Land Tax Receipt", required: true, desc: "Latest Land Tax Clearance" },
  { key: "Citizenship Copy", label: "Citizenship Copy", required: true, desc: "Owner's Citizenship Certificate" },
  { key: "Ghar Bato Sifaris", label: "Ghar Bato Sifaris", required: false, desc: "Road Recommendation Letter" },
  { key: "Road Access", label: "Road Access Certificate", required: false, desc: "Official Road Access Proof" },
  { key: "Soil Test", label: "Soil Test Report", required: false, desc: "Geo-technical Soil Test (optional)" },
];

/* ─── Shared primitives ────────────────────────────────────────────────────── */

const STATUS_CFG = {
  approved: { label: "Approved", icon: <CheckCircle2 size={11} />, cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800" },
  rejected: { label: "Rejected", icon: <XIcon size={11} />, cls: "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800" },
  pending: { label: "Pending", icon: <Clock size={11} className="animate-pulse" />, cls: "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800" },
};

const StatusPill = ({ status }) => {
  const s = STATUS_CFG[status] ?? STATUS_CFG.pending;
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
    info: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400",
  };
  const icons = {
    error: <AlertTriangle size={13} className="shrink-0" />,
    success: <CheckCircle2 size={13} className="shrink-0" />,
    warning: <AlertTriangle size={13} className="shrink-0" />,
    info: <AlertTriangle size={13} className="shrink-0" />,
  };
  return (
    <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium ${styles[type]}`}>
      {icons[type]}
      <span>{children}</span>
    </div>
  );
};

const SectionHeader = ({ icon, title, badge }) => (
  <div className="flex items-center justify-between mb-5">
    <div className="flex items-center gap-2.5">
      <span className="text-primary/70">{icon}</span>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-muted">{title}</h3>
    </div>
    {badge}
  </div>
);

/* ─── Main Component ────────────────────────────────────────────────────────── */

export default function LegalDocVerification({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction, canPerform } = usePermissions();
  const token = localStorage.getItem("token");

  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";
  const isContractorOrEngineer = role === "contractor" || role === "engineer";
  const canReview = isCreatorOrManager;
  const canVerifyItems = isContractorOrEngineer;
  const canSubmit = isCreatorOrManager || isContractorOrEngineer || role === "client";
  const isReadOnly = !canSubmit && !canReview && !canVerifyItems;

  const [legalDoc, setLegalDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: "approved", remarks: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getLegalDocs(token, projectId);
      setLegalDoc(res.data?.[0] || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleUpload = async (docType, file) => {
    if (!verifyAction("upload", project)) return;
    try {
      setUploading(p => ({ ...p, [docType]: true }));
      setError("");
      await uploadLegalDoc(token, projectId, docType, file);
      await fetchDocs();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(p => ({ ...p, [docType]: false }));
    }
  };

  const handleReviewSubmit = async () => {
    const action = reviewModal?.mode === "overall" ? "approve" : "verify_document";
    if (!verifyAction(action, project)) return;
    try {
      setSaving(true);
      setError("");
      if (reviewModal.mode === "overall" && legalDoc) {
        await reviewLegalDocs(token, legalDoc._id, reviewForm.status, reviewForm.remarks);
      } else if (reviewModal.mode === "item" && legalDoc) {
        await reviewDocumentItem(token, legalDoc._id, reviewModal.docId, reviewForm.status, reviewForm.remarks);
      }
      await fetchDocs();
      setReviewModal(null);
      setReviewForm({ status: "approved", remarks: "" });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const getDocItem = (docType) => legalDoc?.documents?.find(d => d.docType === docType) || null;

  const uploadedCount = DOC_TYPES.filter(dt => getDocItem(dt.key)?.fileUrl).length;
  const requiredCount = DOC_TYPES.filter(dt => dt.required).length;
  const requiredUploaded = DOC_TYPES.filter(dt => dt.required && getDocItem(dt.key)?.fileUrl).length;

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
              <Scale size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Land Title Compliance Registry</h2>
              <p className="text-[11px] text-foreground-muted mt-0.5 leading-relaxed max-w-xl">
                Required documentation must be certified by an engineer or contractor prior to starting active project steps.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {/* Progress badge */}
            <div className="text-right">
              <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide">Required docs</p>
              <p className="text-xs font-semibold text-foreground mt-0.5">{requiredUploaded}/{requiredCount} uploaded</p>
            </div>
            {legalDoc && (
              <div className="border-l border-border pl-3">
                <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide mb-1">Overall</p>
                <StatusPill status={legalDoc.overallStatus} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Alerts ───────────────────────────────────────────────────── */}
      {error && <AlertBanner type="error">{error}</AlertBanner>}
      {isReadOnly && <AlertBanner type="info"><Lock size={12} className="shrink-0 mr-1" />Read-only compliance mode active for this workspace.</AlertBanner>}

      {/* ── Document registry table ──────────────────────────────────── */}
      <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[2fr_1fr_2fr_1fr] gap-0 border-b border-border/60 bg-foreground/[0.015] px-5 py-3">
          {["Document", "Status", "Attachment", "Actions"].map((h, i) => (
            <div key={h} className={`text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted ${i === 3 ? "text-right" : ""}`}>
              {h}
            </div>
          ))}
        </div>

        {/* Table rows */}
        <div className="divide-y divide-border/40">
          {DOC_TYPES.map(dt => {
            const item = getDocItem(dt.key);
            const isUploading = uploading[dt.key];

            return (
              <div key={dt.key} className="grid grid-cols-[2fr_1fr_2fr_1fr] gap-0 px-5 py-3.5 items-center hover:bg-foreground/[0.01] transition-colors group">

                {/* Document name */}
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-foreground">{dt.label}</span>
                    {dt.required && <span className="text-red-500 text-xs font-semibold">*</span>}
                  </div>
                  <p className="text-[11px] text-foreground-muted mt-0.5">{dt.desc}</p>
                </div>

                {/* Status */}
                <div>
                  {item
                    ? <StatusPill status={item.status} />
                    : <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted/60 px-2.5 py-1 rounded-md border border-border/50 bg-foreground/[0.02]">
                      <Clock size={10} className="opacity-40" /> Not uploaded
                    </span>
                  }
                </div>

                {/* File attachment */}
                <div className="min-w-0">
                  {item?.fileUrl ? (
                    <a
                      href={`${BACKEND_HOST}${item.fileUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-primary text-[11px] font-medium hover:underline max-w-[200px] truncate"
                      title={item.fileName || "View Document"}
                    >
                      <FileText size={12} className="shrink-0" />
                      <span className="truncate">{item.fileName || "View Document"}</span>
                      <ExternalLink size={10} className="shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-foreground-muted/30 italic">—</span>
                  )}
                  {item?.remarks && (
                    <p className="text-[10px] text-foreground-muted mt-0.5 truncate max-w-[200px] italic" title={item.remarks}>
                      {item.remarks}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2">
                  {(canSubmit || canPerform("upload", project)) && (
                    <label className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-lg border cursor-pointer transition-all active:scale-95 ${isUploading
                        ? "opacity-50 pointer-events-none bg-foreground/5 border-border text-foreground-muted"
                        : "bg-foreground/[0.03] border-border hover:bg-foreground/8 hover:border-border text-foreground"
                      }`}>
                      {isUploading
                        ? <Loader2 size={11} className="animate-spin" />
                        : <Upload size={11} />
                      }
                      {item ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        disabled={isUploading}
                        onChange={e => { const f = e.target.files[0]; if (f) handleUpload(dt.key, f); }}
                      />
                    </label>
                  )}

                  {canVerifyItems && item && (
                    <button
                      onClick={() => {
                        setReviewModal({ mode: "item", docId: item._id });
                        setReviewForm({ status: item.status || "approved", remarks: item.remarks || "" });
                      }}
                      className="text-[11px] font-medium px-3 py-1.5 rounded-lg border border-primary/20 text-primary bg-primary/6 hover:bg-primary/12 transition-all duration-150 cursor-pointer active:scale-95"
                    >
                      Review
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Manager certification banner ─────────────────────────────── */}
      {canReview && legalDoc && (
        <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-primary">Manager Certification Required</p>
            <div className="flex flex-wrap gap-x-4 text-[11px] text-foreground-muted mt-1">
              {legalDoc.submittedBy?.name && <span>Submitted by <span className="font-medium text-foreground">{legalDoc.submittedBy.name}</span></span>}
              {legalDoc.reviewedBy?.name && (
                <span>Reviewed by <span className="font-medium text-foreground">{legalDoc.reviewedBy.name}</span> on {new Date(legalDoc.reviewedAt).toLocaleDateString()}</span>
              )}
            </div>
          </div>
          <button
            onClick={() => {
              setReviewModal({ mode: "overall" });
              setReviewForm({ status: "approved", remarks: "" });
            }}
            className="shrink-0 text-xs font-medium px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-150 cursor-pointer active:scale-95"
          >
            Submit Final Approval
          </button>
        </div>
      )}

      {/* ── Review modal ─────────────────────────────────────────────── */}
      <Modal
        title={
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CheckSquare size={15} className="text-primary shrink-0" />
            {reviewModal?.mode === "overall" ? "Overall Certification" : "Document Review"}
          </span>
        }
        open={!!reviewModal}
        onClose={() => setReviewModal(null)}
        footer={
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setReviewModal(null)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-foreground/5 text-foreground transition-all cursor-pointer active:scale-95"
            >
              Cancel
            </button>
            <button
              disabled={saving}
              onClick={handleReviewSubmit}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-1.5"
            >
              {saving && <Loader2 size={11} className="animate-spin" />}
              {saving ? "Saving…" : "Submit"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-foreground-muted leading-relaxed">
            Certify or reject this Land Title compliance record. The submitter will receive a notification to re-submit if rejected.
          </p>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted block">Decision</label>
            <select
              value={reviewForm.status}
              onChange={e => setReviewForm(p => ({ ...p, status: e.target.value }))}
              className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer transition-colors"
            >
              <option value="approved">Approve</option>
              <option value="rejected">Reject</option>
              <option value="pending">Keep Pending</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted block">Remarks</label>
            <textarea
              value={reviewForm.remarks}
              onChange={e => setReviewForm(p => ({ ...p, remarks: e.target.value }))}
              rows={3}
              placeholder="Add review notes or instructions for the submitter…"
              className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 transition-colors"
            />
          </div>
        </div>
      </Modal>

    </div>
  );
}