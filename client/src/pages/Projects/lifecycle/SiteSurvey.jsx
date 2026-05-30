import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import { getSurveys, saveSurvey, approveSurvey } from "../../../services/lifecycleService.js";
import {
  Ruler,
  FlaskConical,
  Bolt,
  Droplet,
  Compass,
  Upload,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Briefcase,
  FileText,
  User,
  Sparkles,
  Info
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const SOIL_TYPES = ["Sandy", "Clay", "Loamy", "Rocky", "Silty", "Mixed"];
const SLOPE_TYPES = ["Flat", "Gentle", "Moderate", "Steep"];

const STATUS_STYLES = {
  approved: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  rejected: "text-rose-500 bg-rose-500/10 border-rose-500/20",
  pending: "text-amber-500 bg-amber-500/10 border-amber-500/20",
};

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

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

export default function SiteSurveyModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";

  // Project Creator / Manager has full approve/reject authority
  const canApprove = isCreatorOrManager;

  // Creator, PM, Engineer, and Contractor can edit technical data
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
    setForm((p) => ({ ...p, siteDimensions: updated }));
  };

  const handleSave = async () => {
    if (!verifyAction("save", project)) return;
    try {
      setSaving(true);
      setError("");
      await saveSurvey(token, form, reportFile);
      setSuccess("Site survey parameters saved successfully.");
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

  if (loading) return (
    <div className="flex justify-center items-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const engineers = project?.engineers || [];

  return (
    <div className="space-y-6">
      {/* Top Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Compass size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Site Survey & Feasibility Parameters
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Record boundary dimensions, soil bearing capacities, topographical features, and basic utilities access for blueprint verification.
            </p>
          </div>
        </div>
        {survey && (
          <div className="bg-foreground/[0.02] border border-border px-4 py-3 rounded-xl flex items-center gap-3 self-start md:self-auto shrink-0 shadow-2xs">
            <span className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Survey Status</span>
            <StatusChip status={survey.status} />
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

      {!canEdit && (
        <div className="flex items-center gap-2 text-foreground-muted bg-foreground/5 border border-border rounded-xl px-4 py-3 text-xs font-medium">
          <Lock size={14} className="shrink-0" />
          <span>You have read-only access to this feasibility workspace.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4 border-t border-border">
        
        {/* Left Column: Dimensions & Geotechnical Conditions */}
        <div className="space-y-6">
          
          {/* Site Dimensions Card */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <Ruler size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Boundary Dimensions</h3>
            </div>
            <div className="grid grid-cols-3 gap-3.5">
              {["length", "width", "totalArea"].map((field) => (
                <div key={field}>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">
                    {field === "totalArea" ? "Area (sq. ft)" : field === "length" ? "Length (ft)" : "Width (ft)"}
                  </label>
                  <input
                    type="number"
                    disabled={!canEdit || field === "totalArea"}
                    value={form.siteDimensions[field] || ""}
                    onChange={(e) => handleDimChange(field, e.target.value)}
                    placeholder="0"
                    className="w-full bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Soil & Terrain Card */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <FlaskConical size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Soil Mechanics & Terrain</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Soil Classification</label>
                <select
                  disabled={!canEdit}
                  value={form.soilType}
                  onChange={(e) => setForm((p) => ({ ...p, soilType: e.target.value }))}
                  className="w-full bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <option value="">Select Category...</option>
                  {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Slope Contour</label>
                <select
                  disabled={!canEdit}
                  value={form.slopeType}
                  onChange={(e) => setForm((p) => ({ ...p, slopeType: e.target.value }))}
                  className="w-full bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <option value="">Select Contour...</option>
                  {SLOPE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Access, Utilities, and Technical Review */}
        <div className="space-y-6">
          
          {/* Access & Utilities Card */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <Bolt size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Access & Utility Connectivity</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Road Access Width (meters)</label>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={form.roadWidth || ""}
                  onChange={(e) => setForm((p) => ({ ...p, roadWidth: e.target.value }))}
                  placeholder="e.g. 6"
                  className="w-full bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors"
                />
              </div>
              <div className="flex gap-6 pt-1">
                {[
                  { key: "waterAvailability", label: "Water Connectivity", icon: <Droplet size={14} className="text-blue-500 shrink-0" /> },
                  { key: "electricityAvailability", label: "Power Grid Access", icon: <Bolt size={14} className="text-amber-500 shrink-0" /> },
                ].map(({ key, label, icon }) => (
                  <label key={key} className="flex items-center gap-2.5 cursor-pointer select-none group">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={form[key]}
                      onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
                      className="w-4.5 h-4.5 accent-primary cursor-pointer border-border rounded-md"
                    />
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground group-hover:text-primary transition-colors">{icon}{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Engineer & Report Card */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <Briefcase size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Assigned Technical Auditor</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Lead Field Engineer</label>
                <select
                  disabled={!isCreatorOrManager}
                  value={form.assignedEngineer}
                  onChange={(e) => setForm((p) => ({ ...p, assignedEngineer: e.target.value }))}
                  className="w-full bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <option value="">Select Auditor...</option>
                  {engineers.map((eng) => (
                    <option key={eng._id || eng} value={eng._id || eng}>
                      {eng.name || `Engineer ${eng._id || eng}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">
                  Signed Feasibility Report
                </label>
                {survey?.surveyReportUrl && (
                  <a
                    href={`${BACKEND_HOST || ""}${survey.surveyReportUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary text-xs font-bold hover:underline mb-3 cursor-pointer"
                  >
                    <FileText size={13} />
                    <span>{survey.surveyReportName || "View Technical Document"}</span>
                  </a>
                )}
                {canEdit && (
                  <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all border bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs w-fit`}>
                    <Upload size={12} className="shrink-0" />
                    <span>{reportFile ? reportFile.name : survey?.surveyReportUrl ? "Replace Report File" : "Upload Signed PDF"}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => setReportFile(e.target.files[0])}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Survey Notes */}
      <div className="space-y-2 pt-4 border-t border-border">
        <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1">Geotechnical & Site Observations</label>
        <textarea
          disabled={!canEdit}
          value={form.surveyNotes}
          onChange={(e) => setForm((p) => ({ ...p, surveyNotes: e.target.value }))}
          rows={3}
          placeholder="State any terrain characteristics, structural safety issues, or special field notes..."
          className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors disabled:opacity-50"
        />
      </div>

      {/* Action Row */}
      <div className="flex flex-wrap gap-2.5 pt-2">
        {canEdit && (
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
          >
            {saving ? "Saving Changes..." : survey ? "Update Survey Data" : "Save Site Record"}
          </Button>
        )}
        {canApprove && survey && !showApprovePanel && (
          <Button
            variant="secondary"
            onClick={() => setShowApprovePanel(true)}
            className="px-5 py-2 text-xs font-bold rounded-xl active:scale-95"
          >
            Review & Sign Off
          </Button>
        )}
      </div>

      {/* Approval Panel */}
      {showApprovePanel && canApprove && (
        <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl space-y-4 shadow-2xs animate-in fade-in duration-300">
          <div className="flex gap-3 items-center">
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0 animate-pulse">
              <Sparkles size={16} />
            </div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-primary">
              Technical Certification Sign-Off
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Decision Status</label>
              <select
                value={approveForm.status}
                onChange={(e) => setApproveForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4.5 py-3 text-xs font-semibold text-foreground focus:outline-none focus:border-primary cursor-pointer hover:bg-foreground/[0.05] transition-colors"
              >
                <option value="approved">Approve Feasibility ✅</option>
                <option value="rejected">Reject Parameters ❌</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block mb-1.5">Certification Notes</label>
              <input
                type="text"
                value={approveForm.remarks}
                onChange={(e) => setApproveForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="State any special audit logs..."
                className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4.5 py-3 text-xs text-foreground focus:outline-none focus:border-primary transition-colors placeholder-foreground-muted/40 hover:bg-foreground/[0.05]"
              />
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <Button
              variant="primary"
              disabled={approving}
              onClick={handleApprove}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
            >
              {approving ? "Submitting Auditor Decisions..." : "Submit Feasibility Review"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowApprovePanel(false)}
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
