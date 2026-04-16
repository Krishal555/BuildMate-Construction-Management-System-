import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import {
  uploadLegalDoc,
  getLegalDocs,
  reviewLegalDocs,
  reviewDocumentItem,
} from "../../../services/lifecycleService.js";
import { FaFileUpload, FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaEye, FaLock } from "react-icons/fa";

// All Nepal-required document types
const DOC_TYPES = [
  { key: "Lalpurja",           label: "Lalpurja",               required: true,  desc: "Land Ownership Certificate" },
  { key: "Napi Naksa",         label: "Napi Naksa",             required: true,  desc: "Survey / Cadastral Map" },
  { key: "Land Tax Receipt",   label: "Land Tax Receipt",       required: true,  desc: "Latest Land Tax Clearance" },
  { key: "Citizenship Copy",   label: "Citizenship Copy",       required: true,  desc: "Owner's Citizenship Certificate" },
  { key: "Ghar Bato Sifaris",  label: "Ghar Bato Sifaris",      required: false, desc: "Road Recommendation Letter" },
  { key: "Road Access",        label: "Road Access Certificate", required: false, desc: "Official Road Access Proof" },
  { key: "Soil Test",          label: "Soil Test Report",       required: false, desc: "Geo-technical Soil Test (optional)" },
];

const STATUS_STYLES = {
  approved: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  rejected: "text-red-400 bg-red-400/10 border-red-400/30",
  pending:  "text-amber-400 bg-amber-400/10 border-amber-400/30",
};

const StatusChip = ({ status }) => (
  <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
    {status === "approved" ? <FaCheckCircle /> : status === "rejected" ? <FaTimesCircle /> : <FaHourglassHalf />}
    {status || "pending"}
  </span>
);

export default function LegalDocVerification({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const token = localStorage.getItem("token");

  const [legalDoc, setLegalDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});
  const [reviewModal, setReviewModal] = useState(null); // { mode: "overall"|"item", docId? }
  const [reviewForm, setReviewForm] = useState({ status: "approved", remarks: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Role resolution
  const role = user?.role;
  const canSubmit = ["admin", "project_manager", "client"].includes(role);
  const canReview = ["admin", "engineer"].includes(role);
  const isReadOnly = !canSubmit && !canReview;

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

      {/* Document Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DOC_TYPES.map((dt) => {
          const item = getDocStatus(dt.key);
          const isUploading = uploading[dt.key];

          return (
            <div
              key={dt.key}
              className={`card p-5 border rounded-2xl transition-all ${
                item?.status === "approved"
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : item?.status === "rejected"
                  ? "border-red-500/30 bg-red-500/5"
                  : "border-border bg-card"
              }`}
            >
              {/* Doc type header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-black text-sm text-foreground flex items-center gap-2">
                    {dt.label}
                    {dt.required && <span className="text-red-400 text-xs">*</span>}
                  </p>
                  <p className="text-foreground-muted text-xs mt-0.5">{dt.desc}</p>
                </div>
                {item ? <StatusChip status={item.status} /> : (
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full border border-border text-foreground-muted">
                    Not Uploaded
                  </span>
                )}
              </div>

              {/* Uploaded file info */}
              {item?.fileUrl && (
                <div className="flex items-center gap-2 mb-3 p-2 bg-foreground/5 rounded-lg">
                  <FaFileUpload className="text-primary shrink-0" />
                  <a
                    href={`http://localhost:5000${item.fileUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary text-xs font-semibold hover:underline truncate"
                  >
                    {item.fileName || "View Uploaded File"}
                  </a>
                  <FaEye className="text-foreground-muted ml-auto shrink-0" size={12} />
                </div>
              )}

              {/* Remarks from reviewer */}
              {item?.remarks && (
                <p className="text-xs text-foreground-muted italic border-l-2 border-primary/20 pl-2 mb-3">
                  Remarks: {item.remarks}
                </p>
              )}

              {/* Actions */}
              <div className="flex gap-2 flex-wrap">
                {/* Upload button — PM, client, admin */}
                {canSubmit && (
                  <label className={`btn text-xs font-bold uppercase tracking-widest px-3 py-2 rounded-lg cursor-pointer flex items-center gap-2 ${
                    isUploading ? "opacity-50 pointer-events-none" : "btn-secondary"
                  }`}>
                    {isUploading ? (
                      <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <FaFileUpload size={12} />
                    )}
                    {item ? "Re-upload" : "Upload"} Document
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

                {/* Review per-item — admin, engineer */}
                {canReview && item && (
                  <button
                    onClick={() => {
                      setReviewModal({ mode: "item", docId: item._id });
                      setReviewForm({ status: item.status || "approved", remarks: item.remarks || "" });
                    }}
                    className="btn-secondary text-xs font-bold px-3 py-2 rounded-lg uppercase tracking-widest"
                  >
                    Review
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Overall review panel — admin / engineer */}
      {canReview && legalDoc && (
        <div className="card p-6 border border-primary/20 bg-primary/5 rounded-2xl">
          <h3 className="font-black text-sm uppercase tracking-widest text-primary mb-4">
            Admin / Engineer Review Panel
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
