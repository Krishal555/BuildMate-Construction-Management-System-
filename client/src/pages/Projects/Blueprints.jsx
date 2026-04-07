import React, { useState, useEffect } from "react";
import {
    FaCloudUploadAlt, FaImage, FaEye, FaDraftingCompass,
    FaPlus, FaTimes, FaFileAlt, FaCalendarDay, FaUserEdit,
    FaInfoCircle, FaLock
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
    const [viewMode, setViewMode] = useState("grid");

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        version: "1.0",
        file: null
    });

    // ESC CLOSE MODAL (PRO UX)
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
            const project = data.project || data;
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
            await uploadBlueprint(token, projectId, formData);

            setFormData({ title: "", description: "", version: "1.0", file: null });
            setShowForm(false);
            fetchBlueprints();
        } catch (err) {
            alert(err.message || "Upload failed");
        } finally {
            setUploading(false);
        }
    };

    if (!authenticated) {
        return (
            <div className="p-12 flex flex-col items-center justify-center border border-dashed rounded-3xl bg-white/5">
                <FaLock className="text-primary text-3xl mb-4" />
                <h3 className="font-semibold text-lg">Access Restricted</h3>
                <p className="text-sm text-foreground-muted text-center mt-2">
                    Authentication required to access blueprint system.
                </p>
            </div>
        );
    }

    if (loading) return <Loading message="Loading blueprint system..." />;

    return (
        <div className="space-y-8 animate-fade-in">

            {/* HEADER (CLEAN SaaS STYLE) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/5 pb-6">

                <div>
                    <h2 className="text-2xl font-semibold flex items-center gap-3">
                        <FaDraftingCompass className="text-primary" />
                        Technical Blueprints
                    </h2>
                    <p className="text-sm text-foreground-muted mt-1 max-w-xl">
                        Version-controlled engineering documents for project execution.
                    </p>
                </div>

                <div className="flex items-center gap-3">

                    {/* VIEW SWITCH */}
                    <div className="flex border border-white/10 rounded-xl p-1 bg-white/5">
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`px-3 py-2 text-xs rounded-lg transition ${viewMode === "grid" ? "bg-primary text-white" : "text-foreground-muted"
                                }`}
                        >
                            Grid
                        </button>

                        <button
                            onClick={() => setViewMode("list")}
                            className={`px-3 py-2 text-xs rounded-lg transition ${viewMode === "list" ? "bg-primary text-white" : "text-foreground-muted"
                                }`}
                        >
                            List
                        </button>
                    </div>

                    {(canUpload || isAdmin) && (
                        <button
                            onClick={() => setShowForm((p) => !p)}
                            className="px-4 py-3 rounded-xl bg-primary text-white text-xs font-semibold flex items-center gap-2"
                        >
                            {showForm ? <FaTimes /> : <FaPlus />}
                            {showForm ? "Close" : "Upload"}
                        </button>
                    )}
                </div>
            </div>

            {/* UPLOAD FORM (SIMPLIFIED PRO UX) */}
            {showForm && (
                <div className="p-6 rounded-2xl border border-white/10 bg-white/5 space-y-4 animate-fade-in">

                    <input
                        placeholder="Blueprint title"
                        className="w-full p-3 rounded-xl bg-black/20 border border-white/10"
                        value={formData.title}
                        onChange={(e) =>
                            setFormData({ ...formData, title: e.target.value })
                        }
                    />

                    <textarea
                        placeholder="Description"
                        className="w-full p-3 rounded-xl bg-black/20 border border-white/10"
                        rows="4"
                        value={formData.description}
                        onChange={(e) =>
                            setFormData({ ...formData, description: e.target.value })
                        }
                    />

                    <div className="flex gap-3">
                        <input
                            value={formData.version}
                            onChange={(e) =>
                                setFormData({ ...formData, version: e.target.value })
                            }
                            className="w-32 p-3 rounded-xl bg-black/20 border border-white/10"
                        />

                        <label className="flex-1 flex items-center justify-center border border-dashed border-white/20 rounded-xl cursor-pointer">
                            <input type="file" hidden onChange={handleFileChange} />
                            <FaCloudUploadAlt className="mr-2" />
                            Upload File
                        </label>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={uploading}
                        className="w-full py-3 rounded-xl bg-primary text-white font-semibold"
                    >
                        {uploading ? "Uploading..." : "Publish Blueprint"}
                    </button>
                </div>
            )}

            {/* EMPTY STATE */}
            {blueprints.length === 0 ? (
                <div className="text-center p-16 border border-dashed rounded-3xl text-foreground-muted">
                    <FaImage className="mx-auto text-4xl mb-4 opacity-40" />
                    No blueprints available
                </div>
            ) : viewMode === "grid" ? (

                /* GRID (CLEAN SaaS CARDS) */
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">

                    {blueprints.map((bp, i) => (
                        <div
                            key={i}
                            onClick={() => setDetailView(bp)}
                            className="group cursor-pointer rounded-2xl overflow-hidden border border-white/10 bg-white/5 hover:border-primary/40 transition"
                        >

                            <div className="h-40 overflow-hidden">
                                <img
                                    src={bp.file}
                                    className="w-full h-full object-cover group-hover:scale-105 transition"
                                />
                            </div>

                            <div className="p-4 space-y-2">
                                <h3 className="font-semibold truncate">{bp.title}</h3>

                                <div className="text-xs text-foreground-muted flex items-center gap-3">
                                    <span>v{bp.version}</span>
                                    <span>•</span>
                                    <FaCalendarDay />
                                    <span>{new Date(bp.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>

                        </div>
                    ))}
                </div>

            ) : (

                /* LIST VIEW */
                <div className="space-y-3">

                    {blueprints.map((bp, i) => (
                        <div
                            key={i}
                            onClick={() => setDetailView(bp)}
                            className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-white/5 hover:border-primary/40 cursor-pointer"
                        >
                            <img
                                src={bp.file}
                                className="w-16 h-16 object-cover rounded-lg"
                            />

                            <div className="flex-1">
                                <h3 className="font-semibold">{bp.title}</h3>
                                <p className="text-xs text-foreground-muted">
                                    v{bp.version}
                                </p>
                            </div>

                            <FaEye className="text-primary" />
                        </div>
                    ))}
                </div>
            )}

            {/* DETAIL VIEW (FIXED UX MODAL) */}
            {detailView && (
                <div
                    className="fixed inset-0 z-50 bg-black/80 flex"
                    onClick={() => setDetailView(null)}
                >

                    <div className="flex-1 flex items-center justify-center p-6">
                        <img
                            src={detailView.file}
                            className="max-h-full max-w-full rounded-xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>

                    <div
                        className="w-[380px] bg-background border-l border-white/10 p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setDetailView(null)}
                            className="ml-auto block text-sm text-foreground-muted"
                        >
                            ✕ Close
                        </button>

                        <h2 className="text-xl font-semibold">
                            {detailView.title}
                        </h2>

                        <p className="text-sm text-foreground-muted">
                            {detailView.description}
                        </p>

                        <div className="text-xs space-y-2">
                            <div>Version: {detailView.version}</div>
                            <div>Date: {new Date(detailView.createdAt).toLocaleDateString()}</div>
                        </div>

                        <button className="w-full py-3 bg-primary text-white rounded-xl">
                            Download
                        </button>
                    </div>

                </div>
            )}
        </div>
    );
};

export default Blueprints;