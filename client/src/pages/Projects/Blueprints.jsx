import React, { useState, useEffect } from "react";
import { 
    FaCloudUploadAlt, FaImage, FaTrash, FaEye, FaDraftingCompass, 
    FaPlus, FaTimes, FaFileAlt, FaCalendarDay, FaUserEdit, FaInfoCircle, FaLock
} from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import { getProjectById, uploadBlueprint } from "../../services/dashboardService";

const Blueprints = ({ projectId, canUpload, isAdmin }) => {
    const [blueprints, setBlueprints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [detailView, setDetailView] = useState(null);
    const [authenticated, setAuthenticated] = useState(true);
    const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"

    // Form State
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        version: "1.0",
        file: null
    });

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
            const project = data.project || data;
            setBlueprints(project.blueprints || []);
        } catch (err) {
            console.error("Fetch blueprints error:", err);
            if (err.message?.includes("token") || err.message?.includes("Missing token")) {
                setAuthenticated(false);
            }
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
        reader.readAsDataURL(file);
        reader.onloadend = () => {
            setFormData({ ...formData, file: reader.result });
        };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem("token");
        if (!token || !formData.file || !formData.title) return;

        try {
            setUploading(true);
            await uploadBlueprint(token, projectId, formData);

            setFormData({ title: "", description: "", version: "1.0", file: null });
            setShowForm(false);
            fetchBlueprints();
        } catch (err) {
            console.error("Upload error:", err);
            alert(err.message || "Failed to upload blueprint. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    if (!authenticated) {
        return (
            <div className="card p-12 flex flex-col items-center justify-center bg-foreground/5 border-border border-dashed rounded-[40px]">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-6">
                    <FaLock size={24} />
                </div>
                <h3 className="text-xl font-black uppercase tracking-widest text-foreground italic mb-2">Access Restricted</h3>
                <p className="text-sm text-foreground-muted font-medium text-center max-w-xs">Please authenticate first to access the technical architectural archive.</p>
            </div>
        );
    }

    if (loading) return <Loading message="Syncing technical archive..." />;

    return (
        <div className="space-y-8 animate-fade-in pb-10">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/5">
                <div>
                    <h2 className="text-4xl font-black text-foreground flex items-center gap-4 italic group">
                        <div className="p-3 bg-primary/20 rounded-2xl group-hover:rotate-12 transition-transform duration-500">
                            <FaDraftingCompass className="text-primary" /> 
                        </div>
                        Technical <span className="text-primary italic">Blueprints</span>
                    </h2>
                    <p className="text-foreground-muted text-sm font-medium mt-2 max-w-xl">
                        Official technical archive for structural, electrical, and architectural engineering documents. 
                        All plans are version-controlled for site execution.
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    {/* View Toggle */}
                    <div className="flex bg-foreground/5 p-1 rounded-xl border border-white/5 mr-4">
                        <button 
                            onClick={() => setViewMode("grid")}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg>
                        </button>
                        <button 
                            onClick={() => setViewMode("list")}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd"></path></svg>
                        </button>
                    </div>

                    {(canUpload || isAdmin) && (
                        <button 
                            onClick={() => setShowForm(!showForm)}
                            className={`btn ${showForm ? 'btn-secondary' : 'btn-primary'} px-8 py-5 rounded-[24px] flex items-center gap-3 shadow-2xl transition-all group active:scale-95`}
                        >
                            {showForm ? <FaTimes /> : <FaPlus />}
                            <span className="text-[11px] font-black uppercase tracking-widest leading-none">
                                {showForm ? "Cancel" : "Publish Plan"}
                            </span>
                        </button>
                    )}
                </div>
            </header>

            {/* Upload Form */}
            {showForm && (
                <div className="card p-8 bg-gradient-to-br from-primary/5 via-card to-card border-primary/20 animate-in slide-in-from-top duration-500 rounded-[32px]">
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 block px-1">Document Title</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g., First Floor Structural Layout"
                                    className="w-full bg-foreground/5 border border-border p-5 rounded-2xl text-sm focus:border-primary/50 transition-all outline-none font-bold"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 block px-1">Revision vNo.</label>
                                    <input 
                                        type="text" 
                                        placeholder="1.0"
                                        className="w-full bg-foreground/5 border border-border p-5 rounded-2xl text-sm outline-none font-bold text-center"
                                        value={formData.version}
                                        onChange={e => setFormData({ ...formData, version: e.target.value })}
                                    />
                                </div>
                                <div className="flex items-end">
                                    <label className="w-full h-[62px] flex items-center justify-center gap-3 bg-foreground/5 border-2 border-dashed border-border hover:border-primary/50 rounded-2xl cursor-pointer transition-all">
                                        <FaCloudUploadAlt className="text-foreground-muted" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                                            {formData.file ? "File Ready" : "Select File"}
                                        </span>
                                        <input type="file" hidden accept="image/*" onChange={handleFileChange} />
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 block px-1">Summary of Details</label>
                                <textarea 
                                    rows="4"
                                    placeholder="Details about components, dimensions, or specialized instructions for the site team..."
                                    className="w-full bg-foreground/5 border border-border p-5 rounded-2xl text-sm focus:border-primary/50 transition-all outline-none font-medium resize-none"
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col">
                            <label className="text-[10px] font-black uppercase tracking-widest text-primary mb-3 block px-1 text-center">Blueprint Preview</label>
                            <div className="flex-1 min-h-[250px] bg-foreground/5 rounded-3xl border border-divider flex items-center justify-center overflow-hidden group border-dashed relative">
                                {formData.file ? (
                                    <img src={formData.file} alt="Preview" className="w-full h-full object-cover p-2 rounded-3xl" />
                                ) : (
                                    <div className="text-center opacity-30">
                                        <FaImage size={48} className="mx-auto mb-2 text-primary" />
                                        <p className="text-[10px] font-black uppercase tracking-widest">Awaiting Plan Upload</p>
                                    </div>
                                )}
                            </div>
                            <button 
                                type="submit" 
                                disabled={uploading || !formData.file || !formData.title}
                                className="mt-8 btn btn-primary py-5 rounded-2xl shadow-xl shadow-primary/20 font-black uppercase tracking-widest text-xs disabled:opacity-50 disabled:grayscale transition-all active:scale-95"
                            >
                                {uploading ? "Publishing Plan..." : "Authenticate & Archive Document"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {blueprints.length === 0 ? (
                <div className="card p-24 flex flex-col items-center justify-center bg-foreground/5 border-dashed border-border rounded-[48px] opacity-40 hover:opacity-100 transition-all group">
                    <div className="w-24 h-24 bg-foreground/5 rounded-full flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-700">
                        <FaImage size={48} className="text-gray-700" />
                    </div>
                    <p className="text-xl font-black uppercase tracking-widest text-foreground-muted italic pb-2 text-center">No Drawings Archived</p>
                    <p className="text-sm text-gray-600 font-medium text-center max-w-sm">
                        Technical engineering drawings haven't been published for this project workspace yet. 
                        Please notify the project engineer if these assets are required or if you need to upload one.
                    </p>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                    {blueprints.map((bp, idx) => (
                        <div 
                            key={idx} 
                            onClick={() => setDetailView(bp)}
                            className="card group p-0 overflow-hidden bg-card border-border hover:border-primary/40 transition-all rounded-[36px] shadow-2xl relative cursor-pointer"
                        >
                            <div className="p-6 pb-4 flex justify-between items-start">
                                <div className="space-y-1 pr-10">
                                    <h4 className="text-lg font-black text-foreground truncate group-hover:text-primary transition-colors">{bp.title}</h4>
                                    <div className="flex items-center gap-3 text-[10px] text-foreground-muted font-black uppercase tracking-wider">
                                        <span className="text-primary">v{bp.version}</span>
                                        <div className="w-1 h-1 rounded-full bg-border"></div>
                                        <span className="flex items-center gap-1.5"><FaCalendarDay className="text-primary/70" /> {new Date(bp.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="p-3 bg-foreground/5 border border-border rounded-xl text-primary group-hover:bg-primary/20 transition-colors">
                                    <FaFileAlt size={14} />
                                </div>
                            </div>

                            <div className="mx-6 mb-6 rounded-3xl overflow-hidden aspect-[16/10] bg-foreground/5 relative text-center flex items-center justify-center">
                                <img 
                                    src={bp.file} 
                                    alt={bp.title} 
                                    className="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110 opacity-80 group-hover:opacity-100" 
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-6">
                                    <div className="px-6 py-3 bg-primary text-foreground rounded-xl font-black uppercase tracking-widest text-[10px] shadow-2xl scale-75 group-hover:scale-100 transition-transform">
                                        Examine Document
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="space-y-4">
                    {blueprints.map((bp, idx) => (
                        <div 
                            key={idx}
                            onClick={() => setDetailView(bp)}
                            className="card p-4 bg-card border border-border hover:border-primary/40 flex items-center gap-6 transition-all cursor-pointer group"
                        >
                            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-foreground/5 shrink-0 border border-divider">
                                <img src={bp.file} alt={bp.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1">
                                    <h4 className="font-black text-foreground group-hover:text-primary transition-colors truncate">{bp.title}</h4>
                                    <span className="px-2 py-0.5 bg-primary/20 text-primary text-[9px] font-black uppercase rounded border border-primary/20">v{bp.version}</span>
                                </div>
                                <p className="text-[10px] text-foreground-muted font-medium line-clamp-1">{bp.description || "No specific detailed description provided for this blueprint document."}</p>
                            </div>
                            <div className="hidden sm:flex flex-col items-end gap-2 text-right">
                                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                                    <FaCalendarDay size={10} className="text-primary/50" /> {new Date(bp.createdAt).toLocaleDateString()}
                                </div>
                                <div className="p-2 bg-foreground/5 rounded-lg text-primary">
                                    <FaEye size={14} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Detail View Modal */}
            {detailView && (
                <div 
                    className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex flex-col md:flex-row animate-fade-in"
                    onClick={() => setDetailView(null)}
                >
                    <div className="flex-1 h-full flex items-center justify-center p-4 md:p-12 order-2 md:order-1" onClick={e => e.stopPropagation()}>
                        <img 
                            src={detailView.file} 
                            alt={detailView.title} 
                            className="max-w-full max-h-full object-contain shadow-[0_0_120px_rgba(var(--primary-rgb),0.3)] rounded-3xl border border-white/10" 
                        />
                    </div>

                    <div 
                        className="w-full md:w-[450px] h-auto md:h-full bg-card border-l border-white/5 p-10 flex flex-col order-1 md:order-2 overflow-y-auto"
                        onClick={e => e.stopPropagation()}
                    >
                        <header className="flex justify-between items-start mb-10">
                            <div className="p-4 bg-primary/20 text-primary rounded-2xl">
                                <FaDraftingCompass size={24} />
                            </div>
                            <button 
                                onClick={() => setDetailView(null)}
                                className="p-4 text-foreground/30 hover:text-foreground hover:bg-foreground/5 rounded-2xl transition-all"
                            >
                                <FaTimes size={20} />
                            </button>
                        </header>

                        <div className="space-y-10">
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="px-3 py-1 bg-primary text-foreground text-[10px] font-black uppercase rounded-lg shadow-xl shadow-primary/20">Version {detailView.version}</div>
                                    <div className="px-3 py-1 bg-foreground/10 text-foreground-muted text-[10px] font-black uppercase rounded-lg border border-white/5">Verified Plan</div>
                                </div>
                                <h1 className="text-4xl font-black text-foreground italic">{detailView.title}</h1>
                                <p className="text-foreground-muted mt-6 leading-relaxed italic text-sm">
                                    "{detailView.description || "No specific detailed description provided for this blueprint document."}"
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-6 pt-10 border-t border-white/5">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary border border-border"><FaCalendarDay /></div>
                                    <div>
                                        <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1">Upload Date</p>
                                        <p className="font-bold text-gray-200">{new Date(detailView.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric'})}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center text-primary border border-border"><FaUserEdit /></div>
                                    <div>
                                        <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1">Authenticated By</p>
                                        <p className="font-bold text-gray-200">{detailView.uploadedBy?.name || "Professional Staff"}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-10 space-y-4">
                                <button className="w-full btn btn-primary py-5 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-2xl shadow-primary/30">Download Reference High-Res</button>
                                <button onClick={() => window.open(detailView.file, '_blank')} className="w-full py-5 text-foreground-muted hover:text-foreground font-bold uppercase tracking-[0.3em] text-[8px] transition-all flex items-center justify-center gap-2">
                                    <FaEye /> Open in New Workspace Window
                                </button>
                            </div>
                        </div>

                        <footer className="mt-auto pt-10 text-center">
                            <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest opacity-30 flex items-center justify-center gap-2">
                                <FaInfoCircle /> End of Document Log System
                            </p>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Blueprints;
