import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  uploadLegalDoc,
  getLegalDocs,
  reviewLegalDocs,
  reviewDocumentItem,
} from "../../../services/lifecycleService.js";
import { FaFileUpload, FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaEye, FaLock } from "react-icons/fa";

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
  approved: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  rejected: "text-red-400 bg-red-400/10 border-red-400/30",
  pending: "text-amber-400 bg-amber-400/10 border-amber-400/30",
};

const StatusChip = ({ status }) => (
  <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
    {status === "approved" ? <FaCheckCircle /> : status === "rejected" ? <FaTimesCircle /> : <FaHourglassHalf />}
    {status || "pending"}
  </span>
);

export default function LegalDocVerification({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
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
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";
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
    <div className="flex items-center justify-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider text-foreground">
            Legal Land Verification
          </h2>
          <p className="text-foreground-muted text-sm mt-1">
            Upload all required legal documents before project execution. Required docs are marked with *.
          </p>
        </div>
        {legalDoc && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-foreground-muted uppercase tracking-widest">Overall Status:</span>
            <StatusChip status={legalDoc.overallStatus} />
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">
          {error}
        </div>
      )}

      {isReadOnly && (
        <div className="flex items-center gap-2 text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-xl px-4 py-3 text-sm font-semibold">
          <FaLock /> You have read-only access to legal documents.
        </div>
      )}

      {/* Document Registry Table */}
      <div className="overflow-x-auto border border-border/60 rounded-2xl bg-card">
        <table className="w-full text-left border-collapse min-w-[750px]">
          <thead>
            <tr className="border-b border-border bg-foreground/[0.02]">
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Document Type</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Status</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Uploaded File</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Remarks</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {DOC_TYPES.map((dt) => {
              const item = getDocStatus(dt.key);
              const isUploading = uploading[dt.key];

              return (
                <tr key={dt.key} className="hover:bg-foreground/[0.01] transition-colors duration-150">
                  <td className="px-6 py-5">
                    <div>
                      <p className="font-bold text-sm text-foreground flex items-center gap-1.5">
                        {dt.label}
                        {dt.required && <span className="text-red-400 text-xs font-bold">*</span>}
                      </p>
                      <p className="text-xs text-foreground-muted mt-0.5">{dt.desc}</p>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    {item ? <StatusChip status={item.status} /> : (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border border-border/60 text-foreground-muted bg-foreground/5">
                        <FaHourglassHalf size={10} /> Not Uploaded
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    {item?.fileUrl ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={`http://localhost:5000${item.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold hover:underline truncate max-w-[180px]"
                          title={item.fileName || "View Document"}
                        >
                          <FaFileUpload className="shrink-0 text-primary" size={12} />
                          {item.fileName || "View File"}
                        </a>
                        <FaEye className="text-foreground-muted shrink-0" size={11} />
                      </div>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    {item?.remarks ? (
                      <p className="text-xs text-foreground-muted italic leading-relaxed truncate max-w-[200px]" title={item.remarks}>
                        {item.remarks}
                      </p>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Upload button — PM, client, admin */}
                      {canSubmit && (
                        <label className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg cursor-pointer transition-all border ${isUploading ? "opacity-50 pointer-events-none bg-foreground/5" : "bg-foreground/5 border-border hover:bg-foreground/10 text-foreground"
                          }`}>
                          {isUploading ? (
                            <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <FaFileUpload size={10} />
                          )}
                          {item ? "Re-upload" : "Upload"}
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
                        <button
                          onClick={() => {
                            setReviewModal({ mode: "item", docId: item._id });
                            setReviewForm({ status: item.status || "approved", remarks: item.remarks || "" });
                          }}
                          className="inline-flex items-center text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary transition-all"
                        >
                          Review
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Overall review panel — admin / engineer */}
      {canReview && legalDoc && (
        <div className="card p-6 border border-primary/20 bg-primary/5 rounded-2xl">
          <h3 className="font-black text-sm uppercase tracking-widest text-primary mb-4">
            Project Owner / Manager Review Panel
          </h3>
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div>
              <p className="text-foreground-muted text-xs mb-1">
                Submitted by: <strong>{legalDoc.submittedBy?.name}</strong>
              </p>
              {legalDoc.reviewedBy && (
                <p className="text-foreground-muted text-xs">
                  Last reviewed by: <strong>{legalDoc.reviewedBy?.name}</strong> on{" "}
                  {new Date(legalDoc.reviewedAt).toLocaleDateString()}
                </p>
              )}
            </div>
            <div className="sm:ml-auto flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  setReviewModal({ mode: "overall" });
                  setReviewForm({ status: "approved", remarks: "" });
                }}
                className="btn btn-primary text-xs font-black px-4 py-2 uppercase tracking-widest"
              >
                Final Review / Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="font-black text-base uppercase tracking-wider mb-4">
              {reviewModal.mode === "overall" ? "Overall Review" : "Document Review"}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase tracking-widest text-foreground-muted block mb-1">
                  Decision
                </label>
                <select
                  value={reviewForm.status}
                  onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm font-semibold text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="approved">Approve ✅</option>
                  <option value="rejected">Reject ❌</option>
                  <option value="pending">Keep Pending ⏳</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-black uppercase tracking-widest text-foreground-muted block mb-1">
                  Remarks (optional)
                </label>
                <textarea
                  value={reviewForm.remarks}
                  onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
                  rows={3}
                  placeholder="Add any notes for the submitter..."
                  className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary resize-none"
                />
              </div>

              {error && <p className="text-red-400 text-xs">{error}</p>}

              <div className="flex gap-3">
                <button
                  onClick={handleReviewSubmit}
                  disabled={saving}
                  className="btn btn-primary flex-1 font-black text-xs py-3 uppercase tracking-widest"
                >
                  {saving ? "Saving..." : "Submit Review"}
                </button>
                <button
                  onClick={() => setReviewModal(null)}
                  className="btn btn-secondary flex-1 font-black text-xs py-3 uppercase tracking-widest"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
