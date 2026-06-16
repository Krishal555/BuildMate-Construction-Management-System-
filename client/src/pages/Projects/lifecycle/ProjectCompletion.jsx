import React, { useState, useEffect, useContext, useCallback, useRef } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  getCompletion,
  saveCompletion,
  engineerSignOff,
  issueCertificate,
} from "../../../services/lifecycleService.js";
import {
  Award,
  Upload,
  ShieldCheck,
  PenTool,
  Printer,
  Camera,
  CheckCircle2,
  Sparkles,
  Clock,
  Lock,
  FileText,
  AlertTriangle,
  Info
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

export default function ProjectCompletion({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction, canPerform } = usePermissions();
  const token = localStorage.getItem("token");
  const printRef = useRef(null);

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "engineer" || role === "contractor") && role !== "admin";

  // Project Creator / Manager has final certificate issuance authority
  const canIssue = isCreatorOrManager;

  // Creator, PM, Engineer, and Contractor can sign off progress
  const canSignOff = isCreatorOrManager || role === "engineer" || role === "contractor";

  // Creator, PM, Engineer, and Contractor can upload as-built documents
  const canUpload = isCreatorOrManager || role === "engineer" || role === "contractor";

  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [signingOff, setSigningOff] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [notes, setNotes] = useState("");
  const [asBuiltFile, setAsBuiltFile] = useState(null);
  const [photoFiles, setPhotoFiles] = useState([]);

  const fetchCompletion = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getCompletion(token, projectId);
      const c = res.data?.[0] || null;
      setCert(c);
      if (c) setNotes(c.notes || "");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchCompletion(); }, [fetchCompletion]);

  const handleSave = async () => {
    if (!verifyAction("save", project)) return;
    try {
      setSaving(true);
      setError("");
      await saveCompletion(token, projectId, notes, asBuiltFile, photoFiles);
      setAsBuiltFile(null);
      setPhotoFiles([]);
      setSuccess("Completion audits and as-built drawings saved successfully.");
      setTimeout(() => setSuccess(""), 3000);
      await fetchCompletion();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOff = async () => {
    if (!verifyAction("submit", project)) return;
    if (!cert) return;
    try {
      setSigningOff(true);
      await engineerSignOff(token, cert._id);
      setSuccess("Engineer technical sign-off recorded successfully.");
      setTimeout(() => setSuccess(""), 3000);
      await fetchCompletion();
    } catch (e) {
      setError(e.message);
    } finally {
      setSigningOff(false);
    }
  };

  const handleIssue = async () => {
    if (!verifyAction("issue", project)) return;
    if (!cert) return;
    try {
      setIssuing(true);
      setError("");
      await issueCertificate(token, cert._id);
      setSuccess("🎉 Nirman Sampanna Completion Certificate issued successfully!");
      await fetchCompletion();
    } catch (e) {
      setError(e.message);
    } finally {
      setIssuing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return (
    <div className="flex justify-center items-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const isIssued = cert?.completionStatus === "issued";

  return (
    <div className="space-y-6">
      {/* Top Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
            <Award size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Nirman Sampanna (Project Completion)
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Compile final as-built drawings, review completed photostreams, obtain official engineering sign-off, and issue the final regulatory occupancy certificate.
            </p>
          </div>
        </div>
        {cert && (
          <div className="bg-foreground/[0.02] border border-border px-4 py-3 rounded-xl flex items-center gap-3 self-start md:self-auto shrink-0 shadow-2xs">
            <span className="text-xs font-bold text-foreground-muted uppercase tracking-wider">Completion Status</span>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
              isIssued
                ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                : cert.completionStatus === "submitted"
                ? "text-amber-500 bg-amber-500/10 border-amber-500/20"
                : "text-foreground-muted bg-foreground/5 border-border"
            }`}>
              {isIssued ? (
                <ShieldCheck size={12} className="shrink-0" />
              ) : (
                <Clock size={12} className="shrink-0 animate-pulse" />
              )}
              <span className="capitalize">{cert.completionStatus || "draft"}</span>
            </span>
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

      {/* Printable Certificate Showcase */}
      {isIssued && (
        <div className="border border-amber-500/30 bg-amber-500/[0.02] rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500 animate-pulse" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-amber-600">
                Official Completion Certificate Issued
              </h3>
            </div>
            <Button
              variant="secondary"
              onClick={handlePrint}
              className="px-4 py-1.5 text-xs font-bold rounded-xl active:scale-95 flex items-center gap-1.5 print:hidden"
            >
              <Printer size={12} className="shrink-0" />
              <span>Print / Save PDF</span>
            </Button>
          </div>

          {/* Printable Certificate Frame */}
          <div
            ref={printRef}
            className="border-4 double border-amber-500/30 rounded-2xl p-8 bg-background text-center space-y-5 print:border-black print:text-black max-w-2xl mx-auto shadow-2xs"
          >
            <div className="border-b border-amber-500/20 pb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-amber-500 mb-1">Government of Nepal</p>
              <p className="text-[11px] font-bold uppercase tracking-widest text-foreground-muted">BuildMate construction management network</p>
            </div>
            <Award className="text-amber-500 mx-auto animate-spin-slow" size={44} />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Certificate of Completion</h1>
            <p className="text-xs text-foreground-muted leading-relaxed">This hereby certifies that the construction project described below</p>
            <p className="text-lg font-bold text-primary">"{project?.title}"</p>
            <p className="text-xs text-foreground-muted">located at <strong className="text-foreground">{project?.location || project?.district || "Nepal"}</strong></p>
            <p className="text-xs text-foreground-muted max-w-md mx-auto leading-relaxed">has been systematically audited, validated, and found compliant with structural drawings, municipal codes, and stage inspection benchmarks.</p>

            <div className="grid grid-cols-2 gap-4 mt-6 text-left border-t border-b border-border/50 py-4.5 bg-foreground/[0.01]">
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">License Serial</p>
                <p className="text-xs font-bold font-mono text-primary">{cert.certificateNumber}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">Issue Date</p>
                <p className="text-xs font-bold text-foreground">
                  {cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString("en-NP", { year: "numeric", month: "long", day: "numeric" }) : "—"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">Authorized Registrar</p>
                <p className="text-xs font-bold text-foreground">{cert.issuedBy?.name || "Platform Registrar"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">Lead Audit Engineer</p>
                <p className="text-xs font-bold text-foreground flex flex-wrap items-center gap-1.5">
                  <span>{cert.engineerSignOffBy?.name || "—"}</span>
                  {cert.engineerSignOffDate && (
                    <span className="text-[10px] text-foreground-muted font-normal">
                      ({new Date(cert.engineerSignOffDate).toLocaleDateString()})
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="pt-4 flex justify-between items-end">
              <div className="text-left">
                <div className="border-t border-foreground/30 pt-1.5 mt-6 w-32">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted">Office Registry Stamp</p>
                </div>
              </div>
              <p className="text-[9px] text-foreground-muted/40 font-mono select-none">{cert.certificateNumber}</p>
            </div>
          </div>
        </div>
      )}

      {/* Upload and details section */}
      {!isIssued && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4 border-t border-border">
          {/* As-Built Drawing */}
          <div className="bg-card border border-border p-5 rounded-2xl space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <Upload size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">As-Built Blueprints</h3>
            </div>
            {cert?.asBuiltDrawingUrl && (
              <div className="bg-foreground/[0.02] border border-border p-3 rounded-xl flex items-center justify-between">
                <a
                  href={`${BACKEND_HOST || ""}${cert.asBuiltDrawingUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary text-xs font-bold hover:underline cursor-pointer"
                >
                  <FileText size={13} />
                  <span>{cert.asBuiltDrawingName || "View Technical Drawing"}</span>
                </a>
              </div>
            )}
            {(canUpload || canPerform("upload", project)) && (
              <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all border bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs w-fit`}>
                <Upload size={12} className="shrink-0" />
                <span>{asBuiltFile ? asBuiltFile.name : cert?.asBuiltDrawingUrl ? "Replace drawing PDF" : "Upload Signed PDF"}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => setAsBuiltFile(e.target.files[0])}
                />
              </label>
            )}
          </div>

          {/* Final Site Photos */}
          <div className="bg-card border border-border p-5 rounded-2xl space-y-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 border-b border-border">
              <Camera size={16} className="text-primary shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Final Site Documentation
                {cert?.finalPhotos?.length > 0 && (
                  <span className="text-[10px] font-normal text-foreground-muted ml-1.5">({cert.finalPhotos.length} files)</span>
                )}
              </h3>
            </div>
            {cert?.finalPhotos?.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {cert.finalPhotos.map((photo) => (
                  <a key={photo._id || photo.url} href={`${BACKEND_HOST || ""}${photo.url}`} target="_blank" rel="noopener noreferrer" className="relative group overflow-hidden rounded-xl border border-border hover:border-primary transition-all">
                    <img
                      src={`${BACKEND_HOST || ""}${photo.url}`}
                      alt={photo.name || "Site photo"}
                      className="w-16 h-16 object-cover transition-transform group-hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            )}
            {(canUpload || canPerform("upload", project)) && (
              <label className={`inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all border bg-foreground/5 border-border hover:bg-foreground/10 hover:border-border-strong text-foreground active:scale-95 shadow-2xs w-fit`}>
                <Camera size={12} className="shrink-0" />
                <span>{photoFiles.length > 0 ? `${photoFiles.length} Selected` : "Choose Site Images"}</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => setPhotoFiles(Array.from(e.target.files))}
                />
              </label>
            )}
          </div>
        </div>
      )}

      {/* Notes box */}
      {!isIssued && (
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block">Completion Observations</label>
          <textarea
            disabled={!canUpload}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Add warranty limits, minor punchlist remnants, final measurements, or compliance overrides..."
            className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors disabled:opacity-50"
          />
        </div>
      )}

      {/* Progress checklists */}
      {!isIssued && (
        <div className="bg-card border border-border p-5 rounded-2xl space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 pb-2.5 border-b border-border">
            <CheckCircle2 size={16} className="text-primary shrink-0" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Pre-Issuance Compliance Checklist</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[
              { label: "Signed technical as-built blueprints uploaded", done: !!cert?.asBuiltDrawingUrl },
              { label: "Final structural and elevation photo records saved", done: (cert?.finalPhotos?.length || 0) > 0 },
              { label: "Lead engineer sign-off credential secured", done: !!cert?.engineerSignOff },
              { label: "All 4 sequential structural inspections cleared", done: project?.phaseStatuses?.inspection === "approved" },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3 border border-border/60 p-3 rounded-xl bg-foreground/[0.01]">
                {item.done ? (
                  <ShieldCheck className="text-emerald-500 shrink-0 mt-0.5" size={15} />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-border shrink-0 mt-0.5 bg-foreground/5" />
                )}
                <span className={`text-xs font-semibold leading-relaxed ${item.done ? "text-foreground" : "text-foreground-muted opacity-80"}`}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions panel */}
      {!isIssued && (
        <div className="flex flex-wrap gap-2.5 pt-2">
          {/* Save technical files */}
            {(canUpload || canPerform("upload", project)) && (
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
            >
              {saving ? "Saving technical files..." : cert ? "Update technical assets" : "Initialize Completion files"}
            </Button>
          )}

          {/* Engineer sign-off trigger */}
          {canSignOff && cert && !cert.engineerSignOff && (
            <Button
              variant="outline"
              onClick={handleSignOff}
              disabled={signingOff}
              className="px-5 py-2.5 text-xs font-bold rounded-xl active:scale-95 border-primary/30 hover:border-primary-strong text-primary flex items-center gap-1.5"
            >
              <PenTool size={13} className="shrink-0 animate-pulse" />
              <span>{signingOff ? "Recording Signature..." : "Record Technical Sign-Off"}</span>
            </Button>
          )}

          {cert?.engineerSignOff && (
            <div className="bg-blue-500/10 border border-blue-500/20 text-blue-600 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
              <ShieldCheck size={14} className="shrink-0" />
              <span>Engineer signed off by: {cert.engineerSignOffBy?.name || "Field Auditor"}</span>
            </div>
          )}

          {/* Issue certificate */}
          {canIssue && cert && cert.engineerSignOff && (
            <Button
              variant="primary"
              onClick={handleIssue}
              disabled={issuing}
              className="px-5 py-2.5 text-xs font-bold rounded-xl active:scale-95 bg-amber-500 hover:bg-amber-400 border-none text-black flex items-center gap-1.5 shadow-md shadow-amber-500/20"
            >
              <Award size={13} className="shrink-0" />
              <span>{issuing ? "Generating License Certificate..." : "Issue Nirman Sampanna License"}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
