import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import { getSurveys, saveSurvey, approveSurvey } from "../../../services/lifecycleService.js";
import { FaRuler, FaFlask, FaBolt, FaTint, FaRoad, FaUpload, FaCheckCircle, FaTimesCircle } from "react-icons/fa";

const SOIL_TYPES = ["Sandy", "Clay", "Loamy", "Rocky", "Silty", "Mixed"];
const SLOPE_TYPES = ["Flat", "Gentle", "Moderate", "Steep"];

const STATUS_STYLES = {
  approved: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30",
  rejected: "text-red-400 bg-red-400/10 border-red-400/30",
  pending: "text-amber-400 bg-amber-400/10 border-amber-400/30",
};

export default function SiteSurveyModule({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";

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
      setSuccess("Survey saved successfully.");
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
    <div className="flex justify-center items-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const engineers = project?.engineers || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider">Site Survey & Feasibility</h2>
          <p className="text-foreground-muted text-sm mt-1">
            Record site dimensions, soil conditions, and availability of utilities.
          </p>
        </div>
        {survey && (
          <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${STATUS_STYLES[survey.status] || STATUS_STYLES.pending}`}>
            {survey.status === "approved" ? <FaCheckCircle /> : survey.status === "rejected" ? <FaTimesCircle /> : null}
            {survey.status || "pending"}
          </span>
        )}
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}
      {success && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold">{success}</div>}

      {!canEdit && (
        <div className="bg-foreground/5 border border-border text-foreground-muted rounded-xl px-4 py-3 text-sm">
          You have read-only access to this survey.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4 border-t border-border/60">

        {/* Left Column: Dimensions & Geotechnical Conditions */}
        <div className="space-y-8">

          {/* Site Dimensions */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaRuler className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Site Dimensions</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {["length", "width", "totalArea"].map((field) => (
                <div key={field}>
                  <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">
                    {field === "totalArea" ? "Total Area (auto)" : field === "length" ? "Length (ft)" : "Width (ft)"}
                  </label>
                  <input
                    type="number"
                    disabled={!canEdit || field === "totalArea"}
                    value={form.siteDimensions[field] || ""}
                    onChange={(e) => handleDimChange(field, e.target.value)}
                    placeholder="0"
                    className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Soil & Terrain */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaFlask className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Soil & Terrain</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Soil Type</label>
                <select
                  disabled={!canEdit}
                  value={form.soilType}
                  onChange={(e) => setForm((p) => ({ ...p, soilType: e.target.value }))}
                  className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                >
                  <option value="">Select...</option>
                  {SOIL_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Slope Type</label>
                <select
                  disabled={!canEdit}
                  value={form.slopeType}
                  onChange={(e) => setForm((p) => ({ ...p, slopeType: e.target.value }))}
                  className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                >
                  <option value="">Select...</option>
                  {SLOPE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Access, Utilities, and Technical Review */}
        <div className="space-y-8 lg:border-l lg:border-border/60 lg:pl-8">

          {/* Access & Utilities */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaRoad className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Access & Utilities</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Road Width (metres)</label>
                <input
                  type="number"
                  disabled={!canEdit}
                  value={form.roadWidth || ""}
                  onChange={(e) => setForm((p) => ({ ...p, roadWidth: e.target.value }))}
                  placeholder="e.g. 6"
                  className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                />
              </div>
              <div className="flex gap-6">
                {[
                  { key: "waterAvailability", label: "Water Available", icon: <FaTint className="text-blue-400" /> },
                  { key: "electricityAvailability", label: "Electricity Available", icon: <FaBolt className="text-yellow-400" /> },
                ].map(({ key, label, icon }) => (
                  <label key={key} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={form[key]}
                      onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
                      className="w-4 h-4 accent-primary"
                    />
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-foreground">{icon}{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Engineer & Report */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaRoad className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Engineer & Report</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Assigned Engineer</label>
                <select
                  disabled={!isCreatorOrManager}
                  value={form.assignedEngineer}
                  onChange={(e) => setForm((p) => ({ ...p, assignedEngineer: e.target.value }))}
                  className="w-full bg-foreground/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary disabled:opacity-50"
                >
                  <option value="">Select Engineer...</option>
                  {engineers.map((eng) => (
                    <option key={eng._id || eng} value={eng._id || eng}>
                      {eng.name || `Engineer ${eng._id || eng}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">
                  Survey Report (PDF / Image)
                </label>
                {survey?.surveyReportUrl && (
                  <a
                    href={`http://localhost:5000${survey.surveyReportUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary text-xs font-semibold hover:underline block mb-2"
                  >
                    📄 {survey.surveyReportName || "View Uploaded Report"}
                  </a>
                )}
                {canEdit && (
                  <label className="flex items-center gap-2 btn btn-secondary text-xs font-bold px-3 py-2 cursor-pointer w-fit">
                    <FaUpload size={12} />
                    {reportFile ? reportFile.name : survey?.surveyReportUrl ? "Replace Report" : "Upload Report"}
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
      <div className="space-y-2 pt-6 border-t border-border/60">
        <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-2">Technical Survey Notes</label>
        <textarea
          disabled={!canEdit}
          value={form.surveyNotes}
          onChange={(e) => setForm((p) => ({ ...p, surveyNotes: e.target.value }))}
          rows={4}
          placeholder="Add any observations, site-specific notes, or recommendations..."
          className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary resize-none disabled:opacity-50"
        />
      </div>

      {/* Save + Approve row */}
      <div className="flex flex-wrap gap-3">
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn btn-primary font-black text-xs px-6 py-3 uppercase tracking-widest"
          >
            {saving ? "Saving..." : survey ? "Update Survey" : "Save Survey"}
          </button>
        )}
        {canApprove && survey && !showApprovePanel && (
          <button
            onClick={() => setShowApprovePanel(true)}
            className="btn btn-secondary font-black text-xs px-6 py-3 uppercase tracking-widest"
          >
            Review & Approve
          </button>
        )}
      </div>

      {/* Approval panel */}
      {showApprovePanel && canApprove && (
        <div className="card p-6 border border-primary/20 bg-primary/5 rounded-2xl space-y-4">
          <h3 className="font-black text-sm uppercase tracking-widest text-primary">Review Survey</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Decision</label>
              <select
                value={approveForm.status}
                onChange={(e) => setApproveForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
              >
                <option value="approved">Approve ✅</option>
                <option value="rejected">Reject ❌</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Remarks</label>
              <input
                type="text"
                value={approveForm.remarks}
                onChange={(e) => setApproveForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Optional remarks..."
                className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={handleApprove} disabled={approving} className="btn btn-primary text-xs font-black px-6 py-3 uppercase tracking-widest">
              {approving ? "Submitting..." : "Submit Review"}
            </button>
            <button onClick={() => setShowApprovePanel(false)} className="btn btn-secondary text-xs font-black px-6 py-3 uppercase tracking-widest">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
