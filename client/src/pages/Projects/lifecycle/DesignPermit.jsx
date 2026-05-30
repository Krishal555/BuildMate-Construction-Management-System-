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
  Sparkles,
  Lock,
  Layers,
  FileText,
  Compass
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const PLAN_TYPES = [
  { key: "Architectural",  label: "Architectural Plan",  icon: "🏛️",  desc: "Floor plans, elevations, sections" },
  { key: "Structural",     label: "Structural Plan",     icon: "🏗️",  desc: "Column, beam & foundation drawings" },
  { key: "Electrical",     label: "Electrical Plan",     icon: "⚡",  desc: "Wiring diagrams & load schedules" },
  { key: "Plumbing",       label: "Plumbing Plan",       icon: "🔧",  desc: "Water supply & drainage layouts" },
];

const PERMIT_STATUS_STYLES = {
  draft:     "text-foreground-muted bg-foreground/5 border-border",
  submitted: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  approved:  "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  rejected:  "text-rose-500 bg-rose-500/10 border-rose-500/20",
};

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

const StatusChip = ({ status }) => {
  const s = status || "draft";
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${PERMIT_STATUS_STYLES[s] || PERMIT_STATUS_STYLES.draft}`}>
      {s === "approved" ? (
        <ShieldCheck size={12} className="shrink-0" />
      ) : s === "rejected" ? (
        <AlertTriangle size={12} className="shrink-0" />
      ) : s === "submitted" ? (
        <Clock size={12} className="shrink-0 animate-pulse" />
      ) : (
        <FileText size={12} className="shrink-0" />
      )}
      <span className="capitalize">{s}</span>
    </span>
  );
};

export default function DesignPermitModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction, canPerform } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";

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
      setSuccess(`${planType} plan uploaded successfully.`);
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
      setSuccess("Engineering designs submitted for permit approval successfully.");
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
    <div className="flex justify-center items-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const getPlan = (planType) => permit?.plans?.find((p) => p.planType === planType) || null;

  return (
    <div className="space-y-6">
      {/* Top Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Building2 size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Design & Municipal Blueprint Permit
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Compile architectural, structural, electrical, and plumbing engineering files to request legal permits and register official municipal permit numbers.
            </p>
          </div>
        </div>
        {permit && (
          <div className="flex items-center gap-4 self-start md:self-auto shrink-0">
            {permit.permitNumber && (
              <div className="text-right border-r border-border pr-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Permit License</p>
                <p className="text-sm font-bold text-primary">{permit.permitNumber}</p>
              </div>
            )}
            <div className="bg-foreground/[0.02] border border-border px-4 py-3 rounded-xl flex items-center gap-3 shadow-2xs">
              <span className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Permit Status</span>
              <StatusChip status={permit.permitStatus} />
            </div>
          </div>
        )}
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

      {/* Rejection reason alert */}
      {permit?.permitStatus === "rejected" && permit.rejectionReason && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl p-4 text-xs flex gap-2.5 items-start">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block mb-0.5">Permit Rejection Reason Specified:</strong>
            <span className="leading-relaxed opacity-95">{permit.rejectionReason}</span>
          </div>
        </div>
      )}

      {/* Drawing Blueprint Register Table */}
      <div className="overflow-x-auto border border-border rounded-2xl bg-card shadow-xs">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-border bg-foreground/[0.01]">
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Drawing Category</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Upload Status</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted">Audited File Asset</th>
              <th className="px-6 py-4.5 text-xs font-bold text-foreground-muted text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {PLAN_TYPES.map((pt) => {
              const plan = getPlan(pt.key);
              const isUp = uploading[pt.key];

              return (
                <tr key={pt.key} className="hover:bg-foreground/[0.01] transition-all duration-150 group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xl bg-foreground/[0.02] p-1.5 rounded-lg border border-border shrink-0">{pt.icon}</span>
                      <div>
                        <p className="font-semibold text-xs text-foreground">{pt.label}</p>
                        <p className="text-[11px] text-foreground-muted mt-0.5">{pt.desc}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {plan ? (
                      <span className="text-emerald-500 text-xs font-semibold border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 rounded-full inline-flex items-center gap-1.5">
                        <ShieldCheck size={12} className="shrink-0" /> Uploaded
                      </span>
                    ) : (
                      <span className="text-foreground-muted text-xs font-semibold border border-border/80 bg-foreground/[0.02] px-2.5 py-1 rounded-full inline-flex items-center gap-1.5">
                        <Clock size={11} className="shrink-0 opacity-40 animate-pulse" /> Missing
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {plan ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={`${BACKEND_HOST || ""}${plan.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary text-xs font-bold hover:underline truncate max-w-[180px] inline-flex items-center gap-1.5 cursor-pointer"
                          title={plan.fileName || plan.planType}
                        >
                          <FileText size={13} className="shrink-0" />
                          <span>{plan.fileName || plan.planType}</span>
                        </a>
                        <span className="text-[10px] font-bold text-foreground-muted uppercase bg-foreground/5 px-2 py-0.5 rounded border border-border/50">v{plan.version}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-foreground-muted/30 italic">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {plan && ((canUpload) || canPerform("delete", project)) && permit?.permitStatus !== "approved" && (
                        <button
                          onClick={() => handleDeletePlan(plan._id)}
                          className="text-rose-500 hover:text-rose-600 transition-colors p-2 rounded-xl hover:bg-rose-500/10 shrink-0 cursor-pointer active:scale-90"
                          title="Remove plan file"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}

                      {(canUpload || canPerform("upload", project)) && permit?.permitStatus !== "approved" && (
                        <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer transition-all border ${
                          isUp 
                            ? "opacity-50 pointer-events-none bg-foreground/5" 
                            : "bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs"
                        }`}>
                          {isUp ? (
                            <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Upload size={12} className="shrink-0" />
                          )}
                          <span>{plan ? "Replace" : "Upload File"}</span>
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

      {/* Action triggers */}
      <div className="flex flex-wrap gap-2.5">
        {canUpload && permit && ["draft", "rejected"].includes(permit.permitStatus) && permit.plans?.length > 0 && (
          <Button
            variant="primary"
            onClick={handleSubmitForReview}
            disabled={submitting}
            className="px-5 py-2.5 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
          >
            {submitting ? "Submitting plans..." : "Submit to Municipal Permit Registry"}
          </Button>
        )}

        {canApprove && permit?.permitStatus === "submitted" && !showReviewPanel && (
          <Button
            variant="secondary"
            onClick={() => setShowReviewPanel(true)}
            className="px-5 py-2 text-xs font-bold rounded-xl active:scale-95"
          >
            Review & Certify Design License
          </Button>
        )}
      </div>

      {/* Admin review panel */}
      {showReviewPanel && canApprove && (
        <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl space-y-4 shadow-2xs animate-in fade-in duration-300">
          <div className="flex gap-3 items-center">
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0 animate-pulse">
              <Sparkles size={16} />
            </div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-primary">
              Naksa Pass Blueprint Evaluation
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Decision Status</label>
              <select
                value={reviewForm.permitStatus}
                onChange={(e) => setReviewForm((p) => ({ ...p, permitStatus: e.target.value }))}
                className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4.5 py-3 text-xs font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer hover:bg-foreground/[0.05] transition-colors"
              >
                <option value="approved">Approve & Issue License ✅</option>
                <option value="rejected">Reject Drawings & Demand Revisions ❌</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Audit Remarks</label>
              <input
                type="text"
                value={reviewForm.remarks}
                onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="State any review notes..."
                className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4.5 py-3 text-xs text-foreground focus:outline-none focus:border-primary transition-colors placeholder-foreground-muted/40 hover:bg-foreground/[0.05]"
              />
            </div>
            {reviewForm.permitStatus === "rejected" && (
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Rejection / Revision Reason *</label>
                <input
                  type="text"
                  required
                  value={reviewForm.rejectionReason}
                  onChange={(e) => setReviewForm((p) => ({ ...p, rejectionReason: e.target.value }))}
                  placeholder="Specify clear revision directives for architectural/structural corrections..."
                  className="w-full bg-foreground/[0.03] border border-rose-500/20 rounded-xl px-4.5 py-3 text-xs text-foreground focus:outline-none focus:border-rose-500 transition-colors placeholder-foreground-muted/40 hover:bg-foreground/[0.05]"
                />
              </div>
            )}
          </div>
          <div className="flex gap-2.5 pt-2">
            <Button
              variant="primary"
              disabled={reviewing}
              onClick={handleReview}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
            >
              {reviewing ? "Signing Audit Decisions..." : "Submit License Decision"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowReviewPanel(false)}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
