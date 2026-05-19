import React, { useState, useEffect, useContext, useCallback, useRef } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import {
  getCompletion,
  saveCompletion,
  engineerSignOff,
  issueCertificate,
} from "../../../services/lifecycleService.js";
import { FaAward, FaUpload, FaCheckCircle, FaSignature, FaPrint, FaCamera } from "react-icons/fa";

export default function ProjectCompletion({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");
  const printRef = useRef(null);

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";
  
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
      setSuccess("Completion documents saved.");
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
      setSuccess("Engineer sign-off recorded.");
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
      setSuccess("🎉 Completion Certificate issued successfully!");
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
    <div className="flex justify-center items-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const isIssued = cert?.completionStatus === "issued";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider flex items-center gap-3">
            <FaAward className="text-amber-400" /> Nirman Sampanna
          </h2>
          <p className="text-foreground-muted text-sm mt-1">
            Upload final documents, record engineer sign-off, and issue the completion certificate.
          </p>
        </div>
        {cert && (
          <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${
            isIssued
              ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/30"
              : cert.completionStatus === "submitted"
              ? "text-amber-400 bg-amber-400/10 border-amber-400/30"
              : "text-foreground-muted bg-foreground/5 border-border"
          }`}>
            {isIssued && <FaCheckCircle size={10} />} {cert.completionStatus || "draft"}
          </span>
        )}
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}
      {success && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold">{success}</div>}

      {/* If certificate issued — show printable certificate */}
      {isIssued && (
        <div className="border border-amber-400/40 bg-amber-400/[0.02] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-base uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <FaAward /> Certificate of Completion
            </h3>
            <button
              onClick={handlePrint}
              className="btn btn-secondary text-xs font-black px-4 py-2.5 uppercase tracking-widest flex items-center gap-2 print:hidden"
            >
              <FaPrint size={12} /> Print / PDF
            </button>
          </div>

          {/* Printable certificate content */}
          <div
            ref={printRef}
            className="border-2 border-amber-400/40 rounded-xl p-8 bg-background/80 text-center space-y-4 print:border-black print:text-black"
          >
            <div className="border-b border-amber-400/30 pb-4 mb-4">
              <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-400 mb-1">Government of Nepal</p>
              <p className="text-xs font-black uppercase tracking-widest text-foreground-muted">BuildMate Construction Platform</p>
            </div>
            <FaAward className="text-amber-400 mx-auto" size={48} />
            <h1 className="text-2xl font-black tracking-tight text-foreground">Certificate of Completion</h1>
            <p className="text-sm text-foreground-muted">This certifies that the construction project</p>
            <p className="text-xl font-black text-primary">"{project?.title}"</p>
            <p className="text-sm text-foreground-muted">located at <strong>{project?.location || project?.district || "Nepal"}</strong></p>
            <p className="text-sm text-foreground-muted">has been completed in accordance with the approved plans and specifications.</p>

            <div className="grid grid-cols-2 gap-6 mt-6 text-left">
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Certificate Number</p>
                <p className="text-base font-black text-primary">{cert.certificateNumber}</p>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Issue Date</p>
                <p className="text-base font-black text-foreground">
                  {cert.issuedAt ? new Date(cert.issuedAt).toLocaleDateString("en-NP", { year: "numeric", month: "long", day: "numeric" }) : "—"}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Issued By</p>
                <p className="text-base font-black text-foreground">{cert.issuedBy?.name || "Administrator"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Engineer Sign-Off</p>
                <p className="text-base font-black text-foreground">
                  {cert.engineerSignOffBy?.name || "—"}
                  {cert.engineerSignOffDate && (
                    <span className="text-foreground-muted text-xs font-normal ml-2">
                      on {new Date(cert.engineerSignOffDate).toLocaleDateString()}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="border-t border-amber-400/20 pt-4 mt-4 flex justify-between items-end">
              <div className="text-left">
                <div className="border-t border-foreground/30 pt-2 mt-8 w-40">
                  <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">Authorized Signature</p>
                </div>
              </div>
              <p className="text-[10px] text-foreground-muted/60 font-mono">{cert.certificateNumber}</p>
            </div>
          </div>
        </div>
      )}

      {/* Upload section */}
      {!isIssued && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4 border-t border-border/60">
          {/* As-Built Drawing */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaUpload className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">As-Built Drawing</h3>
            </div>
            {cert?.asBuiltDrawingUrl && (
              <a
                href={`http://localhost:5000${cert.asBuiltDrawingUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-primary text-sm font-semibold hover:underline"
              >
                📄 {cert.asBuiltDrawingName || "View As-Built Drawing"}
              </a>
            )}
            {canUpload && (
              <label className="flex items-center gap-2 btn btn-secondary text-xs font-bold px-4 py-2.5 cursor-pointer w-fit rounded-lg">
                <FaUpload size={12} />
                {asBuiltFile ? asBuiltFile.name : cert?.asBuiltDrawingUrl ? "Replace Drawing" : "Upload As-Built Drawing"}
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
          <div className="space-y-4 lg:border-l lg:border-border/60 lg:pl-8">
            <div className="flex items-center gap-2 pb-2 border-b border-border/50">
              <FaCamera className="text-primary text-sm opacity-80" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">
                Final Site Photos
                {cert?.finalPhotos?.length > 0 && (
                  <span className="text-[10px] font-normal text-foreground-muted ml-1">({cert.finalPhotos.length} uploaded)</span>
                )}
              </h3>
            </div>
            {cert?.finalPhotos?.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {cert.finalPhotos.map((photo, i) => (
                  <a key={i} href={`http://localhost:5000${photo.url}`} target="_blank" rel="noopener noreferrer">
                    <img
                      src={`http://localhost:5000${photo.url}`}
                      alt={photo.name || `Photo ${i + 1}`}
                      className="w-16 h-16 object-cover rounded-lg border border-border hover:border-primary transition-colors"
                    />
                  </a>
                ))}
              </div>
            )}
            {canUpload && (
              <label className="flex items-center gap-2 btn btn-secondary text-xs font-bold px-4 py-2.5 cursor-pointer w-fit rounded-lg">
                <FaCamera size={12} />
                {photoFiles.length > 0 ? `${photoFiles.length} selected` : "Add Final Photos"}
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

      {/* Notes */}
      {!isIssued && (
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">Completion Notes</label>
          <textarea
            disabled={!canUpload}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Any final remarks, outstanding items, warranty notes..."
            className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary resize-none disabled:opacity-50"
          />
        </div>
      )}

      {/* Progress checklist */}
      {!isIssued && (
        <div className="card p-5 border-border rounded-2xl">
          <h3 className="font-black text-xs uppercase tracking-widest text-foreground-muted mb-4">Pre-Issuance Checklist</h3>
          <div className="space-y-2">
            {[
              { label: "As-built drawing uploaded",         done: !!cert?.asBuiltDrawingUrl },
              { label: "Final site photos uploaded",        done: (cert?.finalPhotos?.length || 0) > 0 },
              { label: "Engineer sign-off obtained",        done: !!cert?.engineerSignOff },
              { label: "All 4 inspection stages passed",    done: project?.phaseStatuses?.inspection === "approved" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                {item.done
                  ? <FaCheckCircle className="text-emerald-400 shrink-0" size={14} />
                  : <div className="w-3.5 h-3.5 rounded-full border-2 border-border shrink-0" />
                }
                <span className={`text-sm font-semibold ${item.done ? "text-foreground" : "text-foreground-muted"}`}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      {!isIssued && (
        <div className="flex flex-wrap gap-3">
          {/* Save — engineer / admin */}
          {canUpload && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary text-xs font-black px-6 py-3 uppercase tracking-widest"
            >
              {saving ? "Saving..." : cert ? "Update Documents" : "Save Completion Record"}
            </button>
          )}

          {/* Engineer sign-off */}
          {canSignOff && cert && !cert.engineerSignOff && (
            <button
              onClick={handleSignOff}
              disabled={signingOff}
              className="flex items-center gap-2 border border-blue-400/40 text-blue-400 hover:bg-blue-400/10 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors"
            >
              <FaSignature size={13} /> {signingOff ? "Signing..." : "Engineer Sign-Off"}
            </button>
          )}

          {cert?.engineerSignOff && (
            <span className="flex items-center gap-2 text-xs font-black text-blue-400 uppercase tracking-widest border border-blue-400/30 bg-blue-400/10 px-4 py-3 rounded-xl">
              <FaCheckCircle /> Signed Off by {cert.engineerSignOffBy?.name || "Engineer"}
            </span>
          )}

          {/* Issue certificate — admin only */}
          {canIssue && cert && cert.engineerSignOff && (
            <button
              onClick={handleIssue}
              disabled={issuing}
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-black text-xs px-6 py-3 rounded-xl uppercase tracking-widest transition-colors shadow-lg shadow-amber-500/20"
            >
              <FaAward size={13} /> {issuing ? "Issuing..." : "Issue Completion Certificate"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
