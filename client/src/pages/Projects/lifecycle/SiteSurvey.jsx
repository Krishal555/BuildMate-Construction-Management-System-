import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import { getSurveys, saveSurvey, approveSurvey } from "../../../services/lifecycleService.js";
import {
  Ruler,
  FlaskConical,
  Zap,
  Droplets,
  Compass,
  Upload,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Briefcase,
  FileText,
  Lock,
  CheckCircle2,
  X as XIcon,
  Loader2,
  ExternalLink,
  BadgeCheck,
  Save,
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const SOIL_TYPES = ["Sandy", "Clay", "Loamy", "Rocky", "Silty", "Mixed"];
const SLOPE_TYPES = ["Flat", "Gentle", "Moderate", "Steep"];

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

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
      {s.icon}{s.label}
    </span>
  );
};

const AlertBanner = ({ type = "error", children }) => {
  const styles = {
    error: "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400",
    success: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400",
    info: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400",
  };
  const icons = {
    error: <AlertTriangle size={13} className="shrink-0" />,
    success: <CheckCircle2 size={13} className="shrink-0" />,
    info: <Lock size={13} className="shrink-0" />,
  };
  return (
    <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-medium ${styles[type]}`}>
      {icons[type]}<span>{children}</span>
    </div>
  );
};

const CardSection = ({ icon, title, children }) => (
  <div className="rounded-xl border border-border/60 bg-card overflow-hidden">
    <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border/50 bg-foreground/[0.015]">
      <span className="text-primary/70">{icon}</span>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-muted">{title}</h3>
    </div>
    <div className="p-4">{children}</div>
  </div>
);

const FormLabel = ({ children, optional }) => (
  <label className="text-[10px] font-semibold uppercase tracking-[0.08em] text-foreground-muted block mb-1.5">
    {children}{optional && <span className="ml-1 normal-case tracking-normal text-foreground-muted/50">(optional)</span>}
  </label>
);

const fieldCls = (disabled = false) =>
  `w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 transition-colors hover:bg-foreground/5 ${disabled ? "opacity-50 cursor-not-allowed" : ""}`;

/* ─── Main Component ────────────────────────────────────────────────────────── */

export default function SiteSurveyModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";
  const canApprove = isCreatorOrManager;
  const canEdit = isCreatorOrManager || role === "engineer" || role === "contractor";

  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reportFile, setReportFile] = useState(null);

  const [form, setForm] = useState({
    projectId,
    assignedEngineer: "",
    siteDimensions: { length: "", width: "", totalArea: "" },
    soilType: "",
    slopeType: "",
    roadWidth: "",
    waterAvailability: false,
    electricityAvailability: false,
    surveyNotes: "",
  });

  const [approveForm, setApproveForm] = useState({ status: "approved", remarks: "" });
  const [approving, setApproving] = useState(false);
  const [showApprovePanel, setShowApprovePanel] = useState(false);

  const fetchSurvey = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSurveys(token, projectId);
      if (res.data?.length > 0) {
        const s = res.data[0];
        setSurvey(s);
        setForm({
          _id: s._id,
          projectId,
          assignedEngineer: s.assignedEngineer?._id || s.assignedEngineer || "",
          siteDimensions: s.siteDimensions || { length: "", width: "", totalArea: "" },
          soilType: s.soilType || "",
          slopeType: s.slopeType || "",
          roadWidth: s.roadWidth || "",
          waterAvailability: s.waterAvailability || false,
          electricityAvailability: s.electricityAvailability || false,
          surveyNotes: s.surveyNotes || "",
        });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchSurvey(); }, [fetchSurvey]);

  const handleDimChange = (field, val) => {
    const updated = { ...form.siteDimensions, [field]: val };
    if ((field === "length" || field === "width") && updated.length && updated.width) {
      updated.totalArea = (parseFloat(updated.length) * parseFloat(updated.width)).toFixed(2);
    }
    setForm(p => ({ ...p, siteDimensions: updated }));
  };

  const handleSave = async () => {
    if (!verifyAction("save", project)) return;
    try {
      setSaving(true);
      setError("");
      await saveSurvey(token, form, reportFile);
      setSuccess("Site survey saved successfully.");
      setReportFile(null);
      await fetchSurvey();
      setTimeout(() => setSuccess(""), 3000);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!verifyAction("approve", project)) return;
    try {
      setApproving(true);
      setError("");
      await approveSurvey(token, survey._id, approveForm.status, approveForm.remarks);
      await fetchSurvey();
      setShowApprovePanel(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setApproving(false);
    }
  };

  const engineers = project?.engineers || [];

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
              <Compass size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Site Survey & Feasibility</h2>
              <p className="text-[11px] text-foreground-muted mt-0.5 leading-relaxed max-w-xl">
                Record boundary dimensions, soil bearing capacities, topographical features and utility access for blueprint verification.
              </p>
            </div>
          </div>
          {survey && (
            <div className="shrink-0 border-l border-border pl-4">
              <p className="text-[10px] text-foreground-muted font-medium uppercase tracking-wide mb-1">Status</p>
              <StatusPill status={survey.status} />
            </div>
          )}
        </div>
      </div>

      {/* ── Alerts ───────────────────────────────────────────────────── */}
      {error && <AlertBanner type="error">{error}</AlertBanner>}
      {success && <AlertBanner type="success">{success}</AlertBanner>}
      {!canEdit && <AlertBanner type="info">Read-only access — survey data is view-only for your role.</AlertBanner>}

      {/* ── Two-column grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Left column */}
        <div className="space-y-4">

          {/* Boundary dimensions */}
          <CardSection icon={<Ruler size={13} />} title="Boundary Dimensions">
            <div className="grid grid-cols-3 gap-3">
              {[
                { field: "length", label: "Length (ft)" },
                { field: "width", label: "Width (ft)" },
                { field: "totalArea", label: "Area (sq ft)" },
              ].map(({ field, label }) => (
                <div key={field}>
                  <FormLabel>{label}</FormLabel>
                  <input
                    type="number"
                    disabled={!canEdit || field === "totalArea"}
                    value={form.siteDimensions[field] || ""}
                    onChange={e => handleDimChange(field, e.target.value)}
                    placeholder="0"
                    className={fieldCls(!canEdit || field === "totalArea")}
                  />
                </div>
              ))}
            </div>
          </CardSection>

          {/* Soil & terrain */}
          <CardSection icon={<FlaskConical size={13} />} title="Soil Mechanics & Terrain">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FormLabel>Soil Classification</FormLabel>
                <select
                  disabled={!canEdit}
                  value={form.soilType}
                  onChange={e => setForm(p => ({ ...p, soilType: e.target.value }))}
                  className={fieldCls(!canEdit) + " cursor-pointer"}
                >
                  <option value="">Select…</option>
                  {SOIL_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <FormLabel>Slope Contour</FormLabel>
                <select
                  disabled={!canEdit}
                  value={form.slopeType}
                  onChange={e => setForm(p => ({ ...p, slopeType: e.target.value }))}
                  className={fieldCls(!canEdit) + " cursor-pointer"}
                >
                  <option value="">Select…</option>
                  {SLOPE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </CardSection>

        </div>

        {/* Right column */}
        <div className="space-y-4">

          {/* Access & utilities */}
          <CardSection icon={<Zap size={13} />} title="Access & Utility Connectivity">
            <div className="space-y-3.5">
              <div>
                <FormLabel>Road Access Width (m)</FormLabel>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={form.roadWidth || ""}
                  onChange={e => setForm(p => ({ ...p, roadWidth: e.target.value }))}
                  placeholder="e.g. 6"
                  className={fieldCls(!canEdit)}
                />
              </div>
              <div className="flex flex-wrap gap-5 pt-1">
                {[
                  { key: "waterAvailability", label: "Water Supply", icon: <Droplets size={13} className="text-blue-400" /> },
                  { key: "electricityAvailability", label: "Power Grid", icon: <Zap size={13} className="text-amber-400" /> },
                ].map(({ key, label, icon }) => (
                  <label key={key} className="flex items-center gap-2.5 cursor-pointer select-none group">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={form[key]}
                      onChange={e => setForm(p => ({ ...p, [key]: e.target.checked }))}
                      className="w-4 h-4 accent-primary cursor-pointer rounded"
                    />
                    <span className="flex items-center gap-1.5 text-xs font-medium text-foreground group-hover:text-primary transition-colors">
                      {icon}{label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </CardSection>

          {/* Assigned engineer & report */}
          <CardSection icon={<Briefcase size={13} />} title="Technical Auditor & Report">
            <div className="space-y-3.5">
              <div>
                <FormLabel>Lead Field Engineer</FormLabel>
                <select
                  disabled={!isCreatorOrManager}
                  value={form.assignedEngineer}
                  onChange={e => setForm(p => ({ ...p, assignedEngineer: e.target.value }))}
                  className={fieldCls(!isCreatorOrManager) + " cursor-pointer"}
                >
                  <option value="">Select engineer…</option>
                  {engineers.map(eng => (
                    <option key={eng._id || eng} value={eng._id || eng}>
                      {eng.name || `Engineer ${eng._id || eng}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FormLabel>Feasibility Report</FormLabel>
                {survey?.surveyReportUrl && (
                  <a
                    href={`${BACKEND_HOST}${survey.surveyReportUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary text-[11px] font-medium hover:underline mb-2"
                  >
                    <FileText size={12} />
                    {survey.surveyReportName || "View Report"}
                    <ExternalLink size={10} />
                  </a>
                )}
                {canEdit && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-2 rounded-lg border border-border bg-foreground/[0.03] hover:bg-foreground/8 text-foreground cursor-pointer transition-all active:scale-95 w-fit">
                    <Upload size={11} />
                    {reportFile ? reportFile.name : survey?.surveyReportUrl ? "Replace PDF" : "Upload Report"}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={e => setReportFile(e.target.files[0])}
                    />
                  </label>
                )}
              </div>
            </div>
          </CardSection>

        </div>
      </div>

      {/* ── Survey notes (full width) ─────────────────────────────────── */}
      <div>
        <FormLabel>Geotechnical & Site Observations</FormLabel>
        <textarea
          disabled={!canEdit}
          value={form.surveyNotes}
          onChange={e => setForm(p => ({ ...p, surveyNotes: e.target.value }))}
          rows={3}
          placeholder="State any terrain characteristics, structural safety issues, or special field notes…"
          className={`w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 transition-colors ${!canEdit ? "opacity-50" : "hover:bg-foreground/5"}`}
        />
      </div>

      {/* ── Action row ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2.5">
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            {saving ? "Saving…" : survey ? "Update Survey" : "Save Survey"}
          </button>
        )}
        {canApprove && survey && !showApprovePanel && (
          <button
            onClick={() => setShowApprovePanel(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-border bg-card hover:bg-foreground/5 text-foreground transition-all cursor-pointer active:scale-95"
          >
            <BadgeCheck size={12} />
            Review & Sign Off
          </button>
        )}
      </div>

      {/* ── Inline approval panel ────────────────────────────────────── */}
      {showApprovePanel && canApprove && (
        <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BadgeCheck size={14} className="text-primary" />
            <h3 className="text-xs font-semibold text-primary">Technical Certification Sign-Off</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FormLabel>Decision</FormLabel>
              <select
                value={approveForm.status}
                onChange={e => setApproveForm(p => ({ ...p, status: e.target.value }))}
                className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer transition-colors hover:bg-foreground/5"
              >
                <option value="approved">Approve Feasibility</option>
                <option value="rejected">Reject Parameters</option>
              </select>
            </div>
            <div>
              <FormLabel>Certification Notes</FormLabel>
              <input
                type="text"
                value={approveForm.remarks}
                onChange={e => setApproveForm(p => ({ ...p, remarks: e.target.value }))}
                placeholder="Optional audit notes…"
                className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-xs font-medium text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 transition-colors hover:bg-foreground/5"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              disabled={approving}
              onClick={handleApprove}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
            >
              {approving ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle2 size={11} />}
              {approving ? "Submitting…" : "Submit Review"}
            </button>
            <button
              onClick={() => setShowApprovePanel(false)}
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