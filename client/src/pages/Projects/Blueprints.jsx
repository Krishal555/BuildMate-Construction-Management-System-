import React, { useState, useEffect } from "react";
import { FaCloudUploadAlt, FaImage, FaTrash, FaEye, FaDraftingCompass } from "react-icons/fa";
import Loading from "../../components/ui/loading/loading.jsx";
import axios from "axios";

const Blueprints = ({ projectId, isEngineer, isAdmin }) => {
    const [blueprints, setBlueprints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState(null);

    const fetchBlueprints = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBlueprints(res.data.blueprints || []);
        } catch (err) {
            console.error("Fetch blueprints error:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBlueprints();
    }, [projectId]);

    const handleUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = async () => {
            try {
                setUploading(true);
                const token = localStorage.getItem("token");
                await axios.post(`${import.meta.env.VITE_API_URL}/api/projects/${projectId}/blueprints`,
                    { blueprint: reader.result },
                    { headers: { Authorization: `Bearer ${token}` } });

                fetchBlueprints();
            } catch (err) {
                console.error("Upload error:", err);
            } finally {
                setUploading(false);
            }
        };
    };

    if (loading) return <Loading message="Loading technical blueprints..." />;

    return (
        <div className="space-y-8 animate-fade-in">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter flex items-center gap-4 italic">
                        <FaDraftingCompass className="text-primary italic" /> Project <span className="text-primary italic">Blueprints</span>
                    </h2>
                    <p className="text-foreground-muted text-sm font-medium mt-1">Technical architectural plans and engineering drawings for site execution.</p>
                </div>

                {(isEngineer || isAdmin) && (
                    <label className="btn btn-primary px-8 py-4 rounded-2xl flex items-center gap-3 cursor-pointer group shadow-xl shadow-primary/20 active:scale-95 transition-all self-start">
                        {uploading ? <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white" /> : <FaCloudUploadAlt size={18} />}
                        <span className="text-[10px] font-black uppercase tracking-widest">{uploading ? "Uploading..." : "Publish Blueprint"}</span>
                        <input type="file" hidden accept="image/*" onChange={handleUpload} disabled={uploading} />
                    </label>
                )}
            </header>

            {blueprints.length === 0 ? (
                <div className="card p-20 flex flex-col items-center justify-center bg-white/[0.02] border-dashed border-white/5 rounded-[40px] opacity-50 grayscale hover:grayscale-0 transition-all">
                    <FaImage size={64} className="text-gray-700 mb-6" />
                    <p className="text-lg font-black uppercase tracking-widest text-gray-500 italic pb-2">No Blueprints Archived</p>
                    <p className="text-xs text-gray-600 font-medium">Technical staff haven't uploaded blueprints to this workspace yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {blueprints.map((bp, idx) => (
                        <div key={idx} className="card group p-0 overflow-hidden bg-neutral-900 border-white/5 hover:border-primary/40 transition-all rounded-[32px] shadow-2xl relative aspect-[4/3]">
                            <img src={bp} alt={`Blueprint ${idx + 1}`} className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110 opacity-70 group-hover:opacity-100" />

                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6">
                                <div className="flex justify-between items-center">
                                    <h4 className="text-white font-black uppercase tracking-widest text-[11px]">ARCH-DWG-{idx + 1001}</h4>
                                    <button onClick={() => setPreview(bp)} className="p-3 bg-primary text-white rounded-xl shadow-xl hover:scale-110 transition-transform">
                                        <FaEye size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Preview Modal */}
            {preview && (
                <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10" onClick={() => setPreview(null)}>
                    <div className="relative max-w-7xl max-h-full w-full h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
                        <img src={preview} alt="Blueprint HD" className="max-w-full max-h-full object-contain shadow-[0_0_100px_rgba(var(--primary-rgb),0.2)] rounded-3xl" />
                        <button onClick={() => setPreview(null)} className="absolute top-0 right-0 m-4 p-4 text-white/50 hover:text-white transition-colors bg-white/5 rounded-full hover:bg-white/10">
                            <FaTrash size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Blueprints;
