import React, { useState, useEffect, useMemo } from "react";
import {
    FaCloudUploadAlt, FaImage, FaEye, FaDraftingCompass,
    FaPlus, FaTimes, FaFileAlt, FaCalendarDay, FaUserEdit,
    FaInfoCircle, FaLock, FaSearch, FaSortAmountDown, FaDownload, FaHistory
} from "react-icons/fa";

import Loading from "../../components/ui/loading/loading.jsx";
import { getProjectById, uploadBlueprint, updateBlueprint, deleteBlueprint } from "../../services/dashboardService";

const Blueprints = ({ projectId, canUpload, isAdmin }) => {
    const [blueprints, setBlueprints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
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
        if (!window.confirm("Are you sure you want to delete this blueprint?")) return;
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
                <FaLock className="text-primary text-3xl mb-4" />
                <h3 className="font-semibold text-lg">Access Restricted</h3>
                <p className="text-sm text-foreground-muted text-center mt-2">
                    Authentication required to access blueprint system.
                </p>
            </div>
        );
    }

    if (loading) return <Loading message="Syncing document index..." />;

    return (
        <div className="space-y-8 animate-in fade-in duration-700">

            {/* HEADER AREA */}
            <div className="flex flex-col xl:flex-row gap-8 xl:items-end justify-between border-b border-border pb-8">
                <div className="space-y-2">
                    <p className="text-primary font-bold tracking-[0.2em] text-[10px] uppercase flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                        Document Control Center
                    </p>
                    <h2 className="text-4xl font-black tracking-tight flex items-center gap-4 text-foreground">
                        Document Vault & Technical Blueprints
                    </h2>
                    <p className="text-sm text-foreground-muted max-w-2xl leading-relaxed italic border-l-2 border-primary/20 pl-4">
                        Master repository for engineering plans, architectural designs, and site blueprints with version tracking and stakeholder distribution.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    {/* SEARCH BAR */}
                    <div className="relative group">
                        <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted group-focus-within:text-primary transition-colors" />
                        <input 
                            type="text" 
                            placeholder="Find document..."
                            className="bg-foreground/5 border border-border rounded-xl pl-11 pr-4 py-3 text-xs font-semibold focus:ring-2 focus:ring-primary/20 outline-none w-full sm:w-64 transition-all focus:border-primary/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* SORT BUTTON */}
                    <div className="flex bg-foreground/5 rounded-xl border border-border p-1 gap-1">
                        <select 
                            className="bg-transparent text-[10px] font-black uppercase tracking-widest px-3 outline-none cursor-pointer"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="newest" className="bg-card">Newest</option>
                            <option value="oldest" className="bg-card">Oldest</option>
                            <option value="version" className="bg-card">Version</option>
                        </select>
                    </div>

                    <div className="hidden sm:flex bg-foreground/5 rounded-xl border border-border p-1 gap-1">
                        {["All", "Blueprint", "Contract", "Permit"].map(cat => (
                            <button 
                                key={cat}
                                onClick={() => setSearchTerm(cat === "All" ? "" : cat)}
                                className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${searchTerm === cat ? "bg-primary text-foreground" : "text-foreground-muted hover:text-foreground"}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {(canUpload || isAdmin) && (
                        <button
                            onClick={() => setShowForm((p) => !p)}
                            className="btn btn-primary px-6 py-3.5 flex items-center gap-3 font-black uppercase text-[10px] tracking-widest"
                        >
                            {showForm ? <><FaTimes /> Close Dashboard</> : <><FaPlus /> Upload Master</>}
                        </button>
                    )}
                </div>
            </div>

            {/* UPLOAD PANEL */}
            {showForm && (
                <div className="p-8 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 to-card shadow-2xl space-y-6 animate-in slide-in-from-top-8 duration-500 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary"></div>
                    <div>
                        <h3 className="font-black text-xl text-foreground uppercase tracking-widest flex items-center gap-3">
                            <FaCloudUploadAlt className="text-primary" />
                            {editMode ? 'Revise Blueprint Data' : 'Protocol: New Blueprint Upload'}
                        </h3>
                        <p className="text-xs text-foreground-muted mt-1 uppercase tracking-wider font-bold">Ensure file security and version compliance before publishing.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-[10px] uppercase font-black tracking-widest text-foreground-muted ml-1">Document Title</label>
                                <input
                                    placeholder="e.g. Foundation Structural Plan - Block A"
                                    className="w-full p-4 rounded-xl bg-background border border-border outline-none focus:border-primary transition-all font-bold text-foreground"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] uppercase font-black tracking-widest text-foreground-muted ml-1">Revision / Version</label>
                                <div className="flex items-center gap-4 bg-background border border-border rounded-xl px-4 py-1">
                                    <FaHistory className="text-primary/40" />
                                    <input
                                        value={formData.version}
                                        onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                                        className="w-full py-3 bg-transparent outline-none font-mono font-bold text-sm"
                                        placeholder="1.0"
                                    />
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] uppercase font-black tracking-widest text-foreground-muted ml-1">Document Category</label>
                                <select 
                                    className="w-full p-4 rounded-xl bg-background border border-border outline-none focus:border-primary transition-all font-bold text-foreground"
                                    value={formData.docType}
                                    onChange={(e) => setFormData({ ...formData, docType: e.target.value })}
                                >
                                    {["Blueprint", "Architectural", "Structural", "Electrical", "Plumbing", "Contract", "Permit", "Site Report", "Gallery", "Other"].map(opt => (
                                        <option key={opt} value={opt} className="bg-card">{opt}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div className="space-y-1.5">
                                <label className="text-[10px] uppercase font-black tracking-widest text-foreground-muted ml-1">Context & Remarks</label>
                                <textarea
                                    placeholder="Describe specific engineering changes or purpose..."
                                    className="w-full p-4 rounded-xl bg-background border border-border outline-none focus:border-primary transition-all text-sm min-h-[148px]"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-center border-t border-border pt-6 mt-4">
                        <label className="w-full sm:flex-1 flex flex-col items-center justify-center p-6 border-2 border-dashed border-primary/20 rounded-2xl cursor-pointer hover:bg-primary/5 hover:border-primary/40 transition-all group">
                            <input type="file" hidden onChange={handleFileChange} />
                            {formData.file ? (
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-xl flex items-center justify-center"><FaFileAlt /></div>
                                    <div className="text-left">
                                        <p className="text-sm font-black text-foreground uppercase tracking-tight">Image Loaded</p>
                                        <p className="text-[10px] text-foreground-muted">Ready for deployment</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <FaCloudUploadAlt className="text-3xl text-primary mb-2 group-hover:scale-110 transition-transform" />
                                    <span className="text-xs font-black uppercase tracking-widest text-foreground-muted">Stage Engineering File</span>
                                </>
                            )}
                        </label>

                        <div className="w-full sm:w-[320px] flex gap-3">
                            <button 
                                onClick={() => {
                                    setShowForm(false); 
                                    setEditMode(false); 
                                    setActiveBlueprintId(null);
                                    setFormData({ title: "", description: "", version: "1.0", file: null });
                                }} 
                                className="flex-1 py-4 rounded-xl bg-foreground/5 hover:bg-foreground/10 text-foreground font-black uppercase tracking-widest text-[10px] transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={uploading || !formData.file || !formData.title}
                                className="flex-[2] py-4 rounded-xl bg-primary text-foreground font-black uppercase tracking-widest text-[10px] shadow-xl shadow-primary/20 hover:opacity-90 disabled:opacity-50 transition-all active:scale-[0.98]"
                            >
                                {uploading ? "Deploying..." : (editMode ? "Confirm Revision" : "Authorize Upload")}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* VIEW MODES */}
            {filteredAndSortedBlueprints.length === 0 ? (
                <div className="py-32 flex flex-col items-center justify-center border-2 border-dashed border-border rounded-3xl bg-foreground/[0.02] animate-in fade-in duration-500">
                    <div className="w-20 h-20 bg-foreground/5 rounded-full flex items-center justify-center text-foreground-muted mb-4 opacity-30">
                        <FaDraftingCompass size={40} />
                    </div>
                    <h3 className="font-black uppercase tracking-[0.2em] text-foreground-muted text-xs">No Blueprints Documented</h3>
                    <p className="text-sm text-foreground-muted/60 mt-2">The architecture vault is empty for this project.</p>
                </div>
            ) : viewMode === "grid" ? (
                /* ── PROFESSIONAL GRID VIEW ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8">
                    {filteredAndSortedBlueprints.map((bp, i) => (
                        <div
                            key={bp._id || i}
                            onClick={() => setDetailView(bp)}
                            className="group cursor-pointer rounded-[2rem] overflow-hidden border border-border bg-card hover:border-primary/40 transition-all duration-500 shadow-xl hover:shadow-[0_20px_50px_rgba(0,0,0,0.3)] hover:-translate-y-2 relative animate-in fade-in slide-in-from-bottom-8 fill-mode-both"
                            style={{ animationDelay: `${i * 100 + 400}ms`, animationDuration: '800ms' }}
                        >
                            {/* Card Image Area */}
                            <div className="aspect-[4/3] overflow-hidden relative">
                                <img
                                    src={bp.file}
                                    className="w-full h-full object-cover grayscale-[0.3] group-hover:grayscale-0 group-hover:scale-110 transition-all duration-1000"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-70 transition-opacity"></div>
                                
                                {/* Floating Badges */}
                                <div className="absolute top-5 right-5 flex flex-col items-end gap-2">
                                    <div className="bg-primary text-foreground px-3 py-1 rounded-full font-mono text-[10px] font-black shadow-lg">
                                        V{bp.version}
                                    </div>
                                    <div className="bg-foreground/10 backdrop-blur-md text-foreground/80 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border border-border">
                                        {bp.docType || "Technical"}
                                    </div>
                                </div>

                                {/* Hover Action Manifest */}
                                <div className="absolute inset-x-5 bottom-5 transform translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500 ease-out">
                                    <div className="flex items-center gap-2 p-1.5 bg-background/20 backdrop-blur-xl border border-border rounded-2xl shadow-2xl">
                                        <button className="flex-1 py-2.5 bg-primary text-foreground text-[10px] font-black uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity">
                                            Open Manifest
                                        </button>
                                        <div className="w-10 h-10 bg-foreground/20 rounded-xl flex items-center justify-center text-foreground hover:bg-foreground/30 transition-colors">
                                            <FaDownload size={14} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card Content Area */}
                            <div className="p-6 space-y-4">
                                <div className="space-y-1">
                                    <h3 className="font-black text-base text-foreground tracking-tight truncate group-hover:text-primary transition-colors">
                                        {bp.title}
                                    </h3>
                                    <p className="text-[10px] text-foreground-muted truncate italic line-clamp-1">
                                        {bp.description || "No supplemental engineering notes."}
                                    </p>
                                </div>
                                
                                <div className="flex items-center justify-between border-t border-border/50 pt-4 mt-2">
                                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                                        <FaCalendarDay className="text-primary/60" />
                                        {new Date(bp.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </div>
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                        <span className="text-[9px] font-black uppercase text-emerald-500">Live</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* ── PROFESSIONAL LIST VIEW ── */
                <div className="space-y-3 animate-in fade-in slide-in-from-right-4 duration-500">
                    <div className="grid grid-cols-[80px_1fr_120px_120px_180px] gap-6 px-6 py-3 border-b border-border/50 text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                        <span>Preview</span>
                        <span>Document Title & Context</span>
                        <span className="text-center">Revision</span>
                        <span className="text-center">Released</span>
                        <span className="text-right">Action</span>
                    </div>
                    {filteredAndSortedBlueprints.map((bp, i) => (
                        <div
                            key={bp._id || i}
                            onClick={() => setDetailView(bp)}
                            className="group grid grid-cols-[80px_1fr_120px_120px_180px] gap-6 items-center p-4 rounded-2xl border border-border bg-card hover:border-primary/40 hover:bg-foreground/[0.02] cursor-pointer transition-all shadow-sm"
                        >
                            <div className="w-14 h-14 rounded-xl overflow-hidden border border-border bg-black/20">
                                <img src={bp.file} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-bold text-sm text-foreground">{bp.title}</h3>
                                <p className="text-xs text-foreground-muted line-clamp-1 italic">{bp.description || "—"}</p>
                            </div>
                            <div className="text-center">
                                <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full font-mono text-[10px] font-black">
                                    V{bp.version}
                                </span>
                            </div>
                            <div className="text-center text-xs font-bold text-foreground-muted">
                                {new Date(bp.createdAt).toLocaleDateString()}
                            </div>
                            <div className="flex justify-end gap-2">
                                <button className="p-2.5 bg-foreground/5 hover:bg-foreground/10 border border-border text-foreground rounded-xl transition-colors">
                                    <FaEye size={14} />
                                </button>
                                <button className="p-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-foreground border border-primary/20 rounded-xl transition-all">
                                    <FaDownload size={14} />
                                </button>
                                {(canUpload || isAdmin) && (
                                    <button onClick={(e) => {e.stopPropagation(); handleEdit(bp);}} className="p-2.5 bg-foreground/5 hover:bg-foreground/10 border border-border text-foreground rounded-xl transition-colors">
                                        <FaUserEdit size={14} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* DETAIL MODAL PANEL */}
            {detailView && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-300"
                >
                    <div className="absolute inset-0 bg-background/90 backdrop-blur-md" onClick={() => setDetailView(null)}></div>
                    
                    <div className="bg-card w-full max-w-6xl h-full max-h-[90vh] rounded-[2rem] border border-border shadow-[0_0_100px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col lg:flex-row relative z-10 animate-in zoom-in-95 duration-500">
                        {/* Image Viewer Section */}
                        <div className="flex-1 bg-black/50 relative overflow-hidden flex items-center justify-center group/view">
                            <img
                                src={detailView.file}
                                className="max-h-full max-w-full object-contain p-4 group-hover/view:scale-105 transition-transform duration-1000"
                                alt={detailView.title}
                            />
                            <div className="absolute top-6 left-6 flex items-center gap-4">
                                <div className="bg-primary px-4 py-2 rounded-xl text-foreground font-mono font-black text-xs shadow-xl">
                                    REF: {detailView._id?.slice(-8).toUpperCase()}
                                </div>
                            </div>
                            <button 
                                onClick={() => setDetailView(null)}
                                className="absolute top-6 right-6 w-10 h-10 bg-foreground/10 hover:bg-foreground/20 backdrop-blur-xl border border-border rounded-full flex items-center justify-center text-foreground transition-all hover:rotate-90"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        {/* Info Section */}
                        <div className="w-full lg:w-[420px] bg-card border-l border-border flex flex-col">
                            <div className="p-8 flex-1 overflow-y-auto space-y-8">
                                <div>
                                    <div className="flex items-center gap-3 mb-3">
                                        <span className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-lg font-mono text-[10px] font-black">
                                            v{detailView.version}
                                        </span>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                                            Revision Stable
                                        </span>
                                    </div>
                                    <h2 className="text-3xl font-black text-foreground tracking-tight leading-none mb-4">
                                        {detailView.title}
                                    </h2>
                                    <p className="text-foreground-muted text-sm leading-relaxed pb-6 border-b border-border/50 italic">
                                        "{detailView.description || "No supplemental engineering notes provided for this revision."}"
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-1">
                                        <p className="text-[9px] font-black tracking-widest text-foreground-muted uppercase">Release Date</p>
                                        <p className="font-bold text-foreground text-sm flex items-center gap-2">
                                            <FaCalendarDay className="text-primary" size={12} />
                                            {new Date(detailView.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <p className="text-[9px] font-black tracking-widest text-foreground-muted uppercase">Distribution</p>
                                        <p className="font-bold text-emerald-500 text-sm">INTERNAL ONLY</p>
                                    </div>
                                </div>

                                <section className="space-y-4">
                                    <h4 className="text-[10px] font-black tracking-widest text-foreground uppercase border-l-2 border-primary pl-3">Manifest Summary</h4>
                                    <div className="space-y-3 bg-foreground/5 p-4 rounded-2xl border border-border">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-foreground-muted">Format</span>
                                            <span className="font-black text-foreground">Standard Image</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-foreground-muted">Verification</span>
                                            <span className="text-emerald-500 font-black">NPR-CERTIFIED</span>
                                        </div>
                                    </div>
                                </section>
                            </div>

                            <div className="p-8 border-t border-border bg-foreground/[0.02]">
                                <div className="flex flex-col gap-3">
                                    <button className="w-full py-4 bg-primary text-foreground rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-primary/20 flex items-center justify-center gap-3 hover:opacity-90 active:scale-[0.98] transition-all">
                                        <FaDownload /> Secure Download
                                    </button>
                                    {(canUpload || isAdmin) && (
                                        <div className="grid grid-cols-2 gap-3">
                                            <button 
                                                onClick={() => handleEdit(detailView)} 
                                                className="w-full py-3 bg-foreground/5 hover:bg-foreground/10 text-foreground border border-border rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 transition-all"
                                            >
                                                <FaUserEdit /> Edit
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(detailView._id)} 
                                                className="w-full py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/20 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2 transition-all"
                                            >
                                                <FaTimes /> Delete
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Blueprints;