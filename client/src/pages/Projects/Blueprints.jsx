import React, { useState, useEffect, useMemo } from "react";
import {
  CloudUpload,
  Image as ImageIcon,
  Eye,
  Compass,
  Plus,
  X,
  FileText,
  Calendar,
  Edit2,
  Info,
  Lock,
  Search,
  SlidersHorizontal,
  Download,
  History,
  Grid,
  List,
  Trash2,
  ShieldCheck,
  AlertTriangle
} from "lucide-react";

import Loading from "../../components/ui/loading/loading.jsx";
import { usePermissions } from "../../hooks/usePermissions.js";
import { getProjectById, uploadBlueprint, updateBlueprint, deleteBlueprint } from "../../services/dashboardService";
import Button from "../../components/ui/Button.jsx";

const Blueprints = ({ projectId, canUpload, isAdmin }) => {
  const [blueprints, setBlueprints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [project, setProject] = useState(null);
  const { canPerform } = usePermissions();
  const [showForm, setShowForm] = useState(false);
  const [detailView, setDetailView] = useState(null);
  const [authenticated, setAuthenticated] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    version: "1.0",
    docType: "Blueprint",
    file: null
  });
  const [editMode, setEditMode] = useState(false);
  const [activeBlueprintId, setActiveBlueprintId] = useState(null);

  // ESC CLOSE MODAL
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setDetailView(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const fetchBlueprints = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setAuthenticated(false);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await getProjectById(token, projectId);
      const project = data.data || data.project || data;
      setProject(project);
      setBlueprints(project.blueprints || []);
    } catch (err) {
      console.error(err);
      if (err.message?.includes("token")) setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlueprints();
  }, [projectId]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((p) => ({ ...p, file: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token || !formData.file || !formData.title) return;
    try {
      setUploading(true);
      if (editMode && activeBlueprintId) {
        await updateBlueprint(token, projectId, activeBlueprintId, formData);
      } else {
        await uploadBlueprint(token, projectId, formData);
      }
      setFormData({ title: "", description: "", version: "1.0", file: null });
      setShowForm(false);
      setEditMode(false);
      setActiveBlueprintId(null);
      fetchBlueprints();
    } catch (err) {
      alert(err.message || "Operation failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (blueprintId) => {
    if (!window.confirm("Are you sure you want to permanently delete this blueprint?")) return;
    const token = localStorage.getItem("token");
    try {
      await deleteBlueprint(token, projectId, blueprintId);
      setDetailView(null);
      fetchBlueprints();
    } catch (err) { alert(err.message || "Failed to delete"); }
  };

  const handleEdit = (bp) => {
    setFormData({
      title: bp.title,
      description: bp.description,
      version: bp.version,
      docType: bp.docType || "Blueprint",
      file: bp.file
    });
    setActiveBlueprintId(bp._id);
    setEditMode(true);
    setShowForm(true);
    setDetailView(null);
  };

  const filteredAndSortedBlueprints = useMemo(() => {
    return blueprints
      .filter(bp => bp.title.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => {
        if (sortBy === "newest") return new Date(b.createdAt) - new Date(a.createdAt);
        if (sortBy === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
        if (sortBy === "version") return b.version.localeCompare(a.version);
        return 0;
      });
  }, [blueprints, searchTerm, sortBy]);

  if (!authenticated) {
    return (
      <div className="p-12 flex flex-col items-center justify-center border border-dashed rounded-3xl bg-foreground/5 animate-in fade-in slide-in-from-top-4">
        <Lock className="text-primary text-3xl mb-4" />
        <h3 className="font-semibold text-lg">Access Restricted</h3>
        <p className="text-sm text-foreground-muted text-center mt-2">
          Authentication required to access blueprint system.
        </p>
      </div>
    );
  }

  if (loading) return <Loading message="Syncing document index..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header Control Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Compass size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Document Vault & Technical Blueprints
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Master control repository for architectural plans, mechanical schemes, structural models, and license permits with strict version audits.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start xl:self-auto shrink-0 select-none">
          {/* Search bar widget */}
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted/60" />
            <input
              type="text"
              placeholder="Find blueprint..."
              className="bg-foreground/[0.03] border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-semibold focus:outline-none focus:border-primary w-48 sm:w-56 transition-colors shadow-2xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Sort order selection */}
          <select
            className="bg-foreground/[0.03] border border-border rounded-xl px-3 py-2 text-xs font-bold text-foreground focus:outline-none cursor-pointer hover:bg-foreground/[0.05]"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="version">Sort: Version</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex bg-foreground/5 border border-border p-0.5 rounded-xl">
            {[{ id: "grid", icon: <Grid size={13} /> }, { id: "list", icon: <List size={13} /> }].map(({ id, icon }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                className={`p-1.5 rounded-lg transition-all active:scale-95 ${viewMode === id ? "bg-primary text-white shadow-xs" : "text-foreground-muted hover:text-foreground"}`}
              >
                {icon}
              </button>
            ))}
          </div>

          {((canUpload || isAdmin) || canPerform("upload", project)) && (
            <Button
              variant="primary"
              onClick={() => setShowForm((p) => !p)}
              className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
            >
              {showForm ? "Close Drawer" : "Upload File"}
            </Button>
          )}
        </div>
      </div>

      {/* UPLOAD FORM DRAWER */}
      {showForm && (
        <div className="bg-card border border-primary/20 rounded-2xl p-6 shadow-xs relative overflow-hidden animate-in slide-in-from-top-6 duration-300">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wider text-primary flex items-center gap-2">
                <CloudUpload size={14} className="animate-pulse" />
                <span>{editMode ? "Revise Master Blueprint" : "Stage New Blueprint"}</span>
              </h3>
              <p className="text-[10px] text-foreground-muted font-semibold mt-0.5">Publish engineering documents to target workspace channels.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3.5">
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-foreground-muted block mb-1.5">Document Title</label>
                  <input
                    placeholder="e.g. Block A Foundation Slump Model"
                    className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition-colors"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-wider text-foreground-muted block mb-1.5">Revision Version</label>
                    <input
                      value={formData.version}
                      onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                      className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary transition-colors font-mono"
                      placeholder="1.0"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-wider text-foreground-muted block mb-1.5">Document Category</label>
                    <select
                      className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-2 text-xs font-bold text-foreground focus:outline-none cursor-pointer hover:bg-foreground/[0.05]"
                      value={formData.docType}
                      onChange={(e) => setFormData({ ...formData, docType: e.target.value })}
                    >
                      {["Blueprint", "Architectural", "Structural", "Electrical", "Plumbing", "Contract", "Permit", "Site Report", "Gallery", "Other"].map(opt => (
                        <option key={opt} value={opt} className="bg-card">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-foreground-muted block mb-1.5">Context & Revision notes</label>
                <textarea
                  placeholder="State structural modifications, compliance overrides, or license references..."
                  className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors min-h-[110px]"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-center pt-4 border-t border-border/60 select-none">
              <label className="w-full sm:flex-1 flex flex-col items-center justify-center p-6 border border-dashed border-primary/25 rounded-2xl cursor-pointer hover:bg-primary/5 hover:border-primary/45 transition-all group">
                <input type="file" hidden onChange={handleFileChange} />
                {formData.file ? (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center shrink-0 border border-emerald-500/20"><FileText size={18} /></div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-foreground">File Loaded successfully</p>
                      <p className="text-[10px] text-foreground-muted font-semibold mt-0.5">Deploy asset to vault</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <CloudUpload size={22} className="text-primary mb-2 group-hover:scale-105 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-wider text-foreground-muted">Upload Document / Blueprint Drawing</span>
                  </>
                )}
              </label>

              <div className="w-full sm:w-[260px] flex gap-2.5 shrink-0 self-stretch sm:self-auto items-stretch">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setShowForm(false);
                    setEditMode(false);
                    setActiveBlueprintId(null);
                    setFormData({ title: "", description: "", version: "1.0", file: null });
                  }}
                  className="flex-1 text-xs font-bold rounded-xl active:scale-95"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  disabled={uploading || !formData.file || !formData.title}
                  className="flex-[1.5] text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
                >
                  {uploading ? "Deploying..." : (editMode ? "Confirm Revision" : "Authorize Upload")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FILTER BUTTONS ROW */}
      <div className="flex bg-foreground/5 rounded-xl border border-border p-1 gap-1 w-fit select-none">
        {["All", "Blueprint", "Contract", "Permit"].map(cat => (
          <button
            key={cat}
            onClick={() => setSearchTerm(cat === "All" ? "" : cat)}
            className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${(cat === "All" && searchTerm === "") || searchTerm === cat
              ? "bg-primary text-white shadow-xs"
              : "text-foreground-muted hover:text-foreground hover:bg-foreground/5"
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* RENDER GRID OR LIST */}
      {filteredAndSortedBlueprints.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center border border-dashed border-border rounded-2xl bg-foreground/[0.01]">
          <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center text-foreground-muted border border-border mb-3.5">
            <Compass size={20} />
          </div>
          <h3 className="font-bold text-xs uppercase tracking-wider text-foreground-muted">No Documents archived</h3>
          <p className="text-[11px] text-foreground-muted mt-1">The technical vault workspace holds no blueprints currently.</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 select-none">
          {filteredAndSortedBlueprints.map((bp, i) => (
            <div
              key={bp._id || i}
              onClick={() => setDetailView(bp)}
              className="group cursor-pointer rounded-2xl overflow-hidden border border-border bg-card hover:border-primary/30 transition-all duration-300 shadow-2xs hover:shadow-md relative animate-in fade-in duration-300"
            >
              <div className="aspect-[4/3] overflow-hidden relative border-b border-border">
                <img
                  src={bp.file}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-103"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent" />

                <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5">
                  <div className="bg-primary text-white px-2.5 py-0.5 rounded-full font-mono text-[9px] font-bold shadow-xs">
                    V{bp.version}
                  </div>
                  <div className="bg-foreground/10 backdrop-blur-md text-foreground px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border border-border/20">
                    {bp.docType || "Technical"}
                  </div>
                </div>

                <div className="absolute bottom-4 left-4 right-4 transform translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                  <div className="flex items-center gap-2 bg-background/25 backdrop-blur-md border border-border/20 p-1 rounded-xl">
                    <button className="flex-1 py-1.5 bg-primary text-white text-[10px] font-bold uppercase tracking-wider rounded-lg hover:opacity-95 transition-opacity">
                      Open drawing
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                    {bp.title}
                  </h3>
                  <p className="text-[10px] text-foreground-muted truncate italic mt-0.5">
                    {bp.description || "No revision notes recorded."}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border/40 pt-3 select-none">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                    <Calendar size={11} className="text-primary/60 shrink-0" />
                    <span>{new Date(bp.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[8px] font-bold uppercase text-emerald-500">Live</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5 animate-in fade-in duration-300 select-none">
          {filteredAndSortedBlueprints.map((bp, i) => (
            <div
              key={bp._id || i}
              onClick={() => setDetailView(bp)}
              className="group flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:border-primary/20 hover:bg-foreground/[0.005] cursor-pointer transition-all shadow-2xs gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-border shrink-0 bg-background flex items-center justify-center">
                  <img src={bp.file} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-xs text-foreground truncate">{bp.title}</h3>
                  <p className="text-[10px] text-foreground-muted truncate italic mt-0.5">{bp.description || "—"}</p>
                </div>
              </div>
              <div className="flex items-center gap-6 shrink-0">
                <span className="px-2.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-full font-mono text-[9px] font-bold">
                  V{bp.version}
                </span>
                <span className="text-[10px] font-bold text-foreground-muted">
                  {new Date(bp.createdAt).toLocaleDateString()}
                </span>
                <div className="flex gap-2">
                  <button className="p-2 bg-foreground/5 hover:bg-foreground/10 border border-border text-foreground rounded-lg transition-colors">
                    <Eye size={12} />
                  </button>
                  {((canUpload || isAdmin) || canPerform("edit", project)) && (
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(bp); }} className="p-2 bg-foreground/5 hover:bg-foreground/10 border border-border text-foreground rounded-lg transition-colors">
                      <Edit2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DETAIL MODAL PANEL */}
      {detailView && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-300">
          <div className="absolute inset-0" onClick={() => setDetailView(null)} />

          <div className="bg-card w-full max-w-4xl h-full max-h-[80vh] rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col lg:flex-row relative z-10 animate-in zoom-in-95 duration-300 select-none">
            {/* Viewer Screen */}
            <div className="flex-1 bg-black/5 flex items-center justify-center p-4 relative group/view border-r border-border">
              <img
                src={detailView.file}
                className="max-h-full max-w-full object-contain rounded-lg shadow-2xs"
                alt={detailView.title}
              />
              <button
                onClick={() => setDetailView(null)}
                className="absolute top-4 right-4 w-8 h-8 bg-foreground/10 hover:bg-foreground/20 border border-border/20 rounded-full flex items-center justify-center text-foreground transition-all"
              >
                <X size={15} />
              </button>
            </div>

            {/* Blueprint Meta Drawer */}
            <div className="w-full lg:w-[320px] bg-card flex flex-col justify-between p-6 divide-y divide-border/60">
              <div className="space-y-5 pb-5 overflow-y-auto">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-lg font-mono text-[9px] font-bold">
                      V{detailView.version}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">Revision Clear</span>
                  </div>
                  <h3 className="text-base font-bold text-foreground leading-snug">
                    {detailView.title}
                  </h3>
                  {detailView.description && (
                    <p className="text-[11px] text-foreground-muted italic leading-relaxed pt-2">
                      "{detailView.description}"
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted mb-0.5">Deployment</p>
                    <p className="font-bold text-foreground flex items-center gap-1">
                      <Calendar size={11} className="text-primary shrink-0" />
                      <span>{new Date(detailView.createdAt).toLocaleDateString()}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted mb-0.5">Access State</p>
                    <p className="font-bold text-emerald-500">SECURE</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-foreground-muted border-l border-primary pl-2">Vault Specifications</p>
                  <div className="bg-foreground/[0.015] border border-border p-3.5 rounded-xl space-y-2 text-[11px] font-semibold">
                    <div className="flex justify-between">
                      <span className="text-foreground-muted">Drawing Category</span>
                      <span className="text-foreground">{detailView.docType || "Technical"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground-muted">Auditor Registry</span>
                      <span className="text-emerald-500">PLATFORM-APPROVED</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-5 space-y-2">
                <a href={detailView.file} download={`${detailView.title}.jpg`} className="w-full py-2.5 bg-primary text-white rounded-xl font-bold text-xs shadow-md shadow-primary/10 flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-99 transition-all">
                  <Download size={13} className="shrink-0" />
                  <span>Download asset files</span>
                </a>
                {((canUpload || isAdmin) || canPerform("edit", project) || canPerform("delete", project)) && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleEdit(detailView)}
                      className="py-2 bg-foreground/5 hover:bg-foreground/10 border border-border text-foreground rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all active:scale-99"
                    >
                      <Edit2 size={12} className="shrink-0" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(detailView._id)}
                      className="py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 rounded-xl font-bold text-xs flex items-center justify-center gap-1 transition-all active:scale-99"
                    >
                      <Trash2 size={12} className="shrink-0" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Blueprints;