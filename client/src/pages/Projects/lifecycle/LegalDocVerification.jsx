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
  Calendar,
  User,
  Sparkles,
  Info
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";
import Modal from "../../../components/ui/Modal.jsx";

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

// All Nepal-required document types
const DOC_TYPES = [
  { key: "Lalpurja", label: "Lalpurja", required: true, desc: "Land Ownership Certificate" },
  { key: "Napi Naksa", label: "Napi Naksa", required: true, desc: "Survey / Cadastral Map" },
  { key: "Land Tax Receipt", label: "Land Tax Receipt", required: true, desc: "Latest Land Tax Clearance" },
  { key: "Citizenship Copy", label: "Citizenship Copy", required: true, desc: "Owner's Citizenship Certificate" },
  { key: "Ghar Bato Sifaris", label: "Ghar Bato Sifaris", required: false, desc: "Road Recommendation Letter" },
  { key: "Road Access", label: "Road Access Certificate", required: false, desc: "Official Road Access Proof" },
  { key: "Soil Test", label: "Soil Test Report", required: false, desc: "Geo-technical Soil Test (optional)" },
];

const STATUS_STYLES = {
  approved: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  rejected: "text-rose-500 bg-rose-500/10 border-rose-500/20",
  pending: "text-amber-500 bg-amber-500/10 border-amber-500/20",
};

const StatusChip = ({ status }) => {
  const s = status || "pending";
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLES[s] || STATUS_STYLES.pending}`}>
      {s === "approved" ? (
        <ShieldCheck size={12} className="shrink-0" />
      ) : s === "rejected" ? (
        <AlertTriangle size={12} className="shrink-0" />
      ) : (
        <Clock size={12} className="shrink-0 animate-pulse" />
      )}
      <span className="capitalize">{s}</span>
    </span>
  );
};

export default function LegalDocVerification({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction, canPerform } = usePermissions();
  const token = localStorage.getItem("token");

  const [legalDoc, setLegalDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});
  const [reviewModal, setReviewModal] = useState(null); // { mode: "overall"|"item", docId? }
  const [reviewForm, setReviewForm] = useState({ status: "approved", remarks: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";
  const isContractorOrEngineer = (role === "contractor" || role === "engineer");

  // Project Owner / Manager handles overall approvals/rejections
  const canReview = isCreatorOrManager;

  // Contractor and Engineer are the only roles allowed to perform verification/validation of documents
  const canVerifyItems = isContractorOrEngineer;

  // Creator, PM, Client, Contractor, and Engineer can upload documents
  const canSubmit = isCreatorOrManager || isContractorOrEngineer || role === "client";
  const isReadOnly = !canSubmit && !canReview && !canVerifyItems;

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
      setUploading((p) => ({ ...p, [docType]: true }));
      setError("");
      await uploadLegalDoc(token, projectId, docType, file);
      await fetchDocs();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading((p) => ({ ...p, [docType]: false }));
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

  const getDocStatus = (docType) => {
    const item = legalDoc?.documents?.find((d) => d.docType === docType);
    return item || null;
  };

  if (loading) return (
    <div className="flex items-center justify-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Dynamic Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Scale size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Land Title Compliance Registry
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Required documentation and legal verification records must be certified by an engineer or contractor prior to starting active project steps.
            </p>
          </div>
        </div>
        {legalDoc && (
          <div className="bg-foreground/[0.02] border border-border px-4 py-3 rounded-xl flex items-center gap-3 self-start md:self-auto shrink-0 shadow-2xs">
            <span className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Overall Status</span>
            <StatusChip status={legalDoc.overallStatus} />
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isReadOnly && (
        <div className="flex items-center gap-2 text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 text-xs font-semibold">
          <Lock size={14} className="shrink-0" />
          <span>Read-only compliance mode active for this workspace.</span>
        </div>
      )}

      {/* Modern Airtable-style Document Registry Table */}
      <div className="overflow-x-auto border border-border rounded-2xl bg-card shadow-xs">
        <table className="w-full text-left border-collapse min-w-[750px]">
          <thead>
            <tr className="border-b border-border bg-foreground/[0.01]">
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Document Category</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Status</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Verified File Attachment</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Auditor Remarks</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {DOC_TYPES.map((dt) => {
              const item = getDocStatus(dt.key);
              const isUploading = uploading[dt.key];

              return (
                <tr key={dt.key} className="hover:bg-foreground/[0.01] transition-all duration-150 group">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                        {dt.label}
                        {dt.required && <span className="text-rose-500 text-xs font-bold font-mono">*</span>}
                      </p>
                      <p className="text-[11px] text-foreground-muted mt-0.5">{dt.desc}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {item ? <StatusChip status={item.status} /> : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border border-border/80 text-foreground-muted bg-foreground/[0.02]">
                        <Clock size={11} className="shrink-0 opacity-40" /> Not Uploaded
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {item?.fileUrl ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={`${BACKEND_HOST || ""}${item.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary text-xs font-bold hover:underline truncate max-w-[180px] cursor-pointer"
                          title={item.fileName || "View Document"}
                        >
                          <FileText size={13} className="shrink-0" />
                          <span>{item.fileName || "View Document File"}</span>
                        </a>
                        <Eye size={12} className="text-foreground-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {item?.remarks ? (
                      <p className="text-xs text-foreground-muted italic leading-relaxed truncate max-w-[200px]" title={item.remarks}>
                        {item.remarks}
                      </p>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Upload button — PM, client, admin */}
                      {(canSubmit || canPerform("upload", project)) && (
                        <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer transition-all border ${
                          isUploading 
                            ? "opacity-50 pointer-events-none bg-foreground/5" 
                            : "bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs"
                        }`}>
                          {isUploading ? (
                            <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Upload size={12} className="shrink-0" />
                          )}
                          <span>{item ? "Re-upload" : "Upload File"}</span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            disabled={isUploading}
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) handleUpload(dt.key, file);
                            }}
                          />
                        </label>
                      )}

                      {/* Review per-item — Contractor / Engineer only */}
                      {canVerifyItems && item && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setReviewModal({ mode: "item", docId: item._id });
                            setReviewForm({ status: item.status || "approved", remarks: item.remarks || "" });
                          }}
                          className="px-3 py-1.5 rounded-xl active:scale-95 text-xs text-primary bg-primary/10 border-primary/20 hover:bg-primary/20"
                        >
                          Review File
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Overall review panel — Admin / Manager */}
      {canReview && legalDoc && (
        <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-2xs">
          <div className="flex gap-3 items-center">
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0 animate-pulse">
              <Sparkles size={16} />
            </div>
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-primary">
                Manager Certification Pending
              </h3>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-[11px] text-foreground-muted">
                <span>Submitted by: <strong>{legalDoc.submittedBy?.name}</strong></span>
                {legalDoc.reviewedBy && (
                  <span>Reviewed by: <strong>{legalDoc.reviewedBy?.name}</strong> on {new Date(legalDoc.reviewedAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>
          </div>
          <div className="sm:ml-auto shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setReviewModal({ mode: "overall" });
                setReviewForm({ status: "approved", remarks: "" });
              }}
              className="px-4 py-2 cursor-pointer active:scale-95 text-xs font-bold rounded-xl shadow-md shadow-primary/15"
            >
              Submit Final Approval
            </Button>
          </div>
        </div>
      )}

      {/* Dynamic Modal Overlay */}
      <Modal
        title={
          <span className="flex items-center gap-2 text-primary font-bold">
            <CheckSquare size={18} className="shrink-0" />
            <span>{reviewModal?.mode === "overall" ? "Overall Certification Approval" : "Auditor File Audit"}</span>
          </span>
        }
        open={!!reviewModal}
        onClose={() => setReviewModal(null)}
        footer={
          <div className="flex gap-2.5 justify-end w-full sm:w-auto">
            <Button
              variant="secondary"
              onClick={() => setReviewModal(null)}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={saving}
              onClick={handleReviewSubmit}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
            >
              {saving ? "Saving Status..." : "Submit Certification"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-foreground-muted leading-relaxed">
            Certify or reject this Land Title compliance record. The submitter will receive an instant notification update to re-submit if rejected.
          </p>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">
              Decision Status
            </label>
            <select
              value={reviewForm.status}
              onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}
              className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4.5 py-3 text-xs font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer hover:bg-foreground/[0.05] transition-colors"
            >
              <option value="approved">Approve Compliance ✅</option>
              <option value="rejected">Reject & Request Fix ❌</option>
              <option value="pending">Keep Pending ⏳</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">
              Auditor Remarks
            </label>
            <textarea
              value={reviewForm.remarks}
              onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
              rows={3}
              placeholder="State clear reasons or notes for the compliance record..."
              className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
