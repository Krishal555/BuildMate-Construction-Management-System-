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
import { FaFileUpload, FaCheckCircle, FaTimesCircle, FaTrash, FaBuilding } from "react-icons/fa";

const PLAN_TYPES = [
  { key: "Architectural",  label: "Architectural Plan",  icon: "🏛️",  desc: "Floor plans, elevations, sections" },
  { key: "Structural",     label: "Structural Plan",     icon: "🏗️",  desc: "Column, beam & foundation drawings" },
  { key: "Electrical",     label: "Electrical Plan",     icon: "⚡",  desc: "Wiring diagrams & load schedules" },
  { key: "Plumbing",       label: "Plumbing Plan",       icon: "🔧",  desc: "Water supply & drainage layouts" },
];

const PERMIT_STATUS_STYLES = {
  draft:     "text-foreground-muted bg-foreground/5 border-border",
  submitted: "text-amber-400 bg-amber-400/10 border-amber-400/30",
  approved:  "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  rejected:  "text-red-400 bg-red-400/10 border-red-400/30",
};

export default function DesignPermitModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";
  
  // Project Creator / Manager has full approve/reject authority
  const canApprove = isCreatorOrManager;
  
  // Creator, PM, Engineer, and Contractor can upload plans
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

  const handleInitPermit = async () => {
    if (!verifyAction("create", project)) return;
    try {
      setError("");
      await createPermit(token, projectId);
      await fetchPermits();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleUploadPlan = async (planType, file) => {
    if (!verifyAction("upload", project)) return;
    try {
      setUploading((p) => ({ ...p, [planType]: true }));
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
      setUploading((p) => ({ ...p, [planType]: false }));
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
      setSuccess("Submitted for Naksa Pass approval.");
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

  if (loading) return (
    <div className="flex justify-center items-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const getPlan = (planType) => permit?.plans?.find((p) => p.planType === planType) || null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider flex items-center gap-3">
            <FaBuilding className="text-primary" /> Design & Naksa Pass
          </h2>
          <p className="text-foreground-muted text-sm mt-1">
            Upload all 4 design plans then submit for Naksa Pass permit approval.
          </p>
        </div>
        {permit && (
          <div className="flex flex-col items-end gap-2">
            <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${PERMIT_STATUS_STYLES[permit.permitStatus]}`}>
              {permit.permitStatus}
            </span>
            {permit.permitNumber && (
              <div className="text-right">
                <p className="text-[9px] font-black uppercase tracking-widest text-foreground-muted">Permit Number</p>
                <p className="text-sm font-black text-primary">{permit.permitNumber}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}
      {success && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold">{success}</div>}

      {/* Rejection reason */}
      {permit?.permitStatus === "rejected" && permit.rejectionReason && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 text-sm">
          <strong>Rejected:</strong> {permit.rejectionReason}
        </div>
      )}

      {/* Drawing Blueprint Register Table */}
      <div className="overflow-x-auto border border-border/60 rounded-2xl bg-card">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-border bg-foreground/[0.02]">
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Drawing Category</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Status</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted">Version & File</th>
              <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {PLAN_TYPES.map((pt) => {
              const plan = getPlan(pt.key);
              const isUp = uploading[pt.key];

              return (
                <tr key={pt.key} className="hover:bg-foreground/[0.01] transition-colors duration-150">
                  <td className="px-6 py-5">
                    <div>
                      <p className="font-bold text-sm text-foreground flex items-center gap-2">
                        <span>{pt.icon}</span> {pt.label}
                      </p>
                      <p className="text-xs text-foreground-muted mt-0.5">{pt.desc}</p>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    {plan ? (
                      <span className="text-emerald-400 text-[10px] font-black uppercase tracking-widest border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 rounded-full inline-flex items-center gap-1.5">
                        <FaCheckCircle size={10} /> Uploaded
                      </span>
                    ) : (
                      <span className="text-foreground-muted text-[10px] font-black uppercase tracking-widest border border-border/60 bg-foreground/5 px-2.5 py-1 rounded-full inline-flex items-center">
                        Missing
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    {plan ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={`http://localhost:5000${plan.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary text-xs font-semibold hover:underline truncate max-w-[180px] inline-flex items-center gap-1.5"
                          title={plan.fileName || plan.planType}
                        >
                          📄 {plan.fileName || plan.planType}
                        </a>
                        <span className="text-[10px] font-black text-foreground-muted uppercase bg-foreground/5 px-1.5 py-0.5 rounded border border-border/50">v{plan.version}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {plan && canUpload && permit?.permitStatus !== "approved" && (
                        <button
                          onClick={() => handleDeletePlan(plan._id)}
                          className="text-red-400 hover:text-red-300 transition-colors p-2 rounded-lg hover:bg-red-500/10 shrink-0"
                          title="Remove plan"
                        >
                          <FaTrash size={11} />
                        </button>
                      )}

                      {canUpload && permit?.permitStatus !== "approved" && (
                        <label className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg cursor-pointer transition-all border ${
                          isUp ? "opacity-50 pointer-events-none bg-foreground/5" : "bg-foreground/5 border-border hover:bg-foreground/10 text-foreground"
                        }`}>
                          {isUp ? (
                            <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <FaFileUpload size={10} />
                          )}
                          {plan ? "Replace" : "Upload"}
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="hidden"
                            disabled={isUp}
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) handleUploadPlan(pt.key, file);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3">
        {/* Submit for review — engineer / PM / admin, when has plans and status is draft */}
        {canUpload && permit && ["draft", "rejected"].includes(permit.permitStatus) && permit.plans?.length > 0 && (
          <button
            onClick={handleSubmitForReview}
            disabled={submitting}
            className="btn btn-primary font-black text-xs px-6 py-3 uppercase tracking-widest"
          >
            {submitting ? "Submitting..." : "Submit for Naksa Pass Approval"}
          </button>
        )}

        {/* Admin review */}
        {canApprove && permit?.permitStatus === "submitted" && !showReviewPanel && (
          <button
            onClick={() => setShowReviewPanel(true)}
            className="btn btn-secondary font-black text-xs px-6 py-3 uppercase tracking-widest"
          >
            Review & Approve Permit
          </button>
        )}
      </div>

      {/* Admin review panel */}
      {showReviewPanel && canApprove && (
        <div className="card p-6 border border-primary/20 bg-primary/5 rounded-2xl space-y-4">
          <h3 className="font-black text-sm uppercase tracking-widest text-primary">Naksa Pass Review</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Decision</label>
              <select
                value={reviewForm.permitStatus}
                onChange={(e) => setReviewForm((p) => ({ ...p, permitStatus: e.target.value }))}
                className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
              >
                <option value="approved">Approve — Issue Permit Number ✅</option>
                <option value="rejected">Reject ❌</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Remarks</label>
              <input
                type="text"
                value={reviewForm.remarks}
                onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Optional remarks..."
                className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
              />
            </div>
            {reviewForm.permitStatus === "rejected" && (
              <div className="sm:col-span-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Rejection Reason *</label>
                <input
                  type="text"
                  value={reviewForm.rejectionReason}
                  onChange={(e) => setReviewForm((p) => ({ ...p, rejectionReason: e.target.value }))}
                  placeholder="Specify why permit is rejected..."
                  className="w-full bg-foreground/5 border border-red-500/30 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-400"
                />
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={handleReview} disabled={reviewing} className="btn btn-primary text-xs font-black px-6 py-3 uppercase tracking-widest">
              {reviewing ? "Processing..." : "Submit Decision"}
            </button>
            <button onClick={() => setShowReviewPanel(false)} className="btn btn-secondary text-xs font-black px-6 py-3 uppercase tracking-widest">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
