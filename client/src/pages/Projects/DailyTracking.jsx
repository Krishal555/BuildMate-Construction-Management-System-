import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjects, getDailyLogs, createDailyLog } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { FaPlus, FaImage, FaCalendarAlt, FaHistory, FaCheckCircle, FaTrash, FaListAlt, FaTimes, FaThLarge, FaList, FaFilter, FaStar, FaQuoteLeft } from "react-icons/fa";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import ClientFeedback from "../../components/projects/ClientFeedback.jsx";

const DailyTracking = ({ projectId }) => {
    const { user } = useContext(AuthContext);
    const [projects, setProjects] = useState([]);
    const [selectedProject, setSelectedProject] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [logs, setLogs] = useState([]);
    const [selectedLog, setSelectedLog] = useState(null); // For popup details

    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    const localISOTime = new Date(now - tzOffset).toISOString().slice(0, 16);
    const [logDate, setLogDate] = useState(localISOTime);
    const [materialEntries, setMaterialEntries] = useState([]);
    const [proofImage, setProofImage] = useState("");
    const [notes, setNotes] = useState("");
    const [viewMode, setViewMode] = useState("card"); // 'card' or 'list'
    const [filterDate, setFilterDate] = useState("");

    const fetchProjects = useCallback(async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const data = await getProjects(token);
            if (data?.error) setError(data.error);
            else setProjects(data?.projects || (Array.isArray(data) ? data : []));
        } catch (err) {
            setError("Failed to fetch projects.");
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchLogs = useCallback(async (projectId) => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await getDailyLogs(token, projectId);
            if (res?.success) {
                setLogs(res.logs);
                return res.logs;
            } else {
                setError(res?.message || "Failed to fetch logs.");
                return [];
            }
        } catch (err) {
            setError("Error fetching daily logs.");
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    const handleProjectSelect = useCallback(async (e) => {
        const projectId = e.target.value;
        const project = projects.find((p) => p._id === projectId);
        setSelectedProject(project);

        if (project) {
            const fetchedLogs = await fetchLogs(projectId);

            // Calculate previously used quantities
            const usedMap = {};
            fetchedLogs.forEach(log => {
                log.materials.forEach(m => {
                    usedMap[m.materialName] = (usedMap[m.materialName] || 0) + (m.usedQuantity || 0);
                });
            });

            if (project.materials && project.materials.length > 0) {
                setMaterialEntries(project.materials.map(m => {
                    const previouslyUsed = usedMap[m.name] || 0;
                    const available = (m.quantity || 0) - previouslyUsed;
                    return {
                        materialName: m.name,
                        unit: m.unit || "unit",
                        unitPrice: m.unitPrice || 0,
                        usedQuantity: 0,
                        cost: 0,
                        availableQuantity: available,
                        leftQuantity: available,
                    };
                }));
            } else {
                setMaterialEntries([]);
            }
        } else {
            setLogs([]);
            setMaterialEntries([]);
        }
        setError("");
        setSuccess("");
    }, [projects, fetchLogs]);

    useEffect(() => {
        if (user) fetchProjects();
    }, [user, fetchProjects]);

    useEffect(() => {
        if (projectId && projects.length > 0) {
            const project = projects.find(p => p._id === projectId);
            if (project) {
                // Simulate an event to reuse the handleProjectSelect logic
                handleProjectSelect({ target: { value: projectId } });
            }
        }
    }, [projectId, projects, handleProjectSelect]);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setProofImage(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const addMaterialEntry = () => {
        setMaterialEntries([...materialEntries, { materialName: "", unit: "unit", unitPrice: 0, usedQuantity: 0, cost: 0, leftQuantity: 0, availableQuantity: 0 }]);
    };

    const updateMaterialEntry = (index, field, value) => {
        const newEntries = [...materialEntries];
        newEntries[index][field] = value;

        if (field === "usedQuantity" || field === "unitPrice") {
            const used = Number(newEntries[index].usedQuantity) || 0;
            const price = Number(newEntries[index].unitPrice) || 0;
            newEntries[index].cost = used * price;

            if (field === "usedQuantity") {
                const available = newEntries[index].availableQuantity || 0;
                newEntries[index].leftQuantity = available - used;
            }
        }

        setMaterialEntries(newEntries);
    };

    const removeMaterialEntry = (index) => {
        const newEntries = [...materialEntries];
        newEntries.splice(index, 1);
        setMaterialEntries(newEntries);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedProject) {
            setError("Please select a project first.");
            return;
        }
        if (!proofImage) {
            setError("Proof image is required.");
            return;
        }
        if (materialEntries.length === 0) {
            setError("Please add at least one material entry.");
            return;
        }

        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const payload = {
                projectId: selectedProject._id,
                date: logDate,
                materials: materialEntries,
                proofImage,
                notes,
            };

            const res = await createDailyLog(token, payload);
            if (res?.success) {
                setSuccess("Daily material log saved successfully!");
                setProofImage("");
                setNotes("");

                // Refetch logs to update history and recalculate available amounts
                const fetchedLogs = await fetchLogs(selectedProject._id);

                // Recalculate available amounts
                const usedMap = {};
                fetchedLogs.forEach(log => {
                    log.materials.forEach(m => {
                        usedMap[m.materialName] = (usedMap[m.materialName] || 0) + (m.usedQuantity || 0);
                    });
                });

                if (selectedProject.materials) {
                    setMaterialEntries(selectedProject.materials.map(m => {
                        const previouslyUsed = usedMap[m.name] || 0;
                        const available = (m.quantity || 0) - previouslyUsed;
                        return {
                            materialName: m.name,
                            unit: m.unit || "unit",
                            unitPrice: m.unitPrice || 0,
                            usedQuantity: 0,
                            cost: 0,
                            availableQuantity: available,
                            leftQuantity: available,
                        };
                    }));
                } else {
                    setMaterialEntries([]);
                }
            } else {
                setError(res?.message || "Failed to save log.");
            }
        } catch (err) {
            setError("An error occurred while saving the log.");
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('ne-NP', { style: 'currency', currency: 'NPR', minimumFractionDigits: 0 }).format(amount);

    const totalDailyCost = materialEntries.reduce((sum, m) => sum + (m.cost || 0), 0);

    const isClient = selectedProject?.client?._id === user?._id || selectedProject?.client === user?._id;

    return (
        <div className="animate-fade-in max-w-7xl mx-auto py-4">
            {!projectId && <Breadcrumbs />}
            <header className="mb-8">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight flex items-center gap-4">
                    {isClient ? "Project Monitor" : "Daily Material Tracking"}
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-lg shadow-primary"></div>
                </h1>
                <p className="text-foreground-muted mt-2 text-base md:text-lg">
                    {isClient ? "Visual audit of site progress and material usage archives" : "Log daily material usage and site progress photos"}
                </p>
            </header>

            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {success && <SuccessNotification message={success} onClose={() => setSuccess("")} />}
            {loading && <Loading message="Processing..." />}

            <div className={`grid grid-cols-1 ${isClient ? "" : "lg:grid-cols-3"} gap-8`}>
                {/* FORM SECTION (Hidden for Clients) */}
                {!isClient && (
                    <div className="lg:col-span-2 space-y-6">
                        <div className="card border-border bg-card p-6 md:p-8">
                            {!projectId && (
                                <div className="mb-8 flex justify-between items-center gap-4">
                                    <div className="w-full">
                                        <label className="block text-xs font-bold text-foreground-muted uppercase tracking-widest mb-2">
                                            Select Project
                                        </label>
                                        <select
                                            className="input-field w-full text-lg"
                                            onChange={handleProjectSelect}
                                            value={selectedProject?._id || ""}
                                        >
                                            <option value="">-- Choose a Project --</option>
                                            {projects.map((p) => (
                                                <option key={p._id} value={p._id}>{p.title}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}

                            {selectedProject && (
                                <form onSubmit={handleSubmit} className="space-y-8">
                                    {/* Date & Cost Summary */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-xs font-bold text-foreground-muted uppercase tracking-widest mb-2">
                                                <FaCalendarAlt className="inline mr-2" /> Log Date
                                            </label>
                                            <input
                                                type="datetime-local"
                                                className="input-field w-full"
                                                value={logDate}
                                                onChange={(e) => setLogDate(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 flex flex-col justify-center">
                                            <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Total Estimated Cost Today</p>
                                            <p className="text-2xl font-black text-primary">{formatCurrency(totalDailyCost)}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-foreground-muted uppercase tracking-widest mb-2">
                                            Notes / Remarks
                                        </label>
                                        <input
                                            type="text"
                                            className="input-field w-full"
                                            placeholder="e.g. Concrete poured on site B"
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                        />
                                    </div>

                                    {/* Materials */}
                                    <div>
                                        <div className="flex justify-between items-center mb-4">
                                            <label className="block text-xs font-bold text-foreground-muted uppercase tracking-widest">
                                                <FaListAlt className="inline mr-2" /> Materials Used & Left
                                            </label>
                                            <button type="button" onClick={addMaterialEntry} className="text-primary hover:text-primary-focus text-sm font-bold flex items-center gap-1">
                                                <FaPlus /> Add Extra Material
                                            </button>
                                        </div>

                                        <div className="space-y-4">
                                            {materialEntries.map((m, idx) => (
                                                <div key={idx} className="flex flex-wrap md:flex-nowrap gap-4 items-end bg-foreground/5 p-4 rounded-xl border border-border transition-all hover:bg-foreground/5">
                                                    <div className="flex-1 w-full md:w-auto">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Material Name</label>
                                                        <input
                                                            type="text"
                                                            placeholder="Material Name"
                                                            className="input-field w-full"
                                                            value={m.materialName}
                                                            onChange={(e) => updateMaterialEntry(idx, "materialName", e.target.value)}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="w-24">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Unit Price</label>
                                                        <input
                                                            type="number"
                                                            placeholder="Price"
                                                            className="input-field w-full text-xs font-bold"
                                                            value={m.unitPrice}
                                                            onChange={(e) => updateMaterialEntry(idx, "unitPrice", e.target.value)}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="w-16">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Unit</label>
                                                        <input
                                                            type="text"
                                                            placeholder="unit"
                                                            className="input-field w-full text-xs"
                                                            value={m.unit}
                                                            onChange={(e) => updateMaterialEntry(idx, "unit", e.target.value)}
                                                        />
                                                    </div>
                                                    <div className="w-24">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Used Qty</label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            step="0.01"
                                                            className="input-field w-full text-emerald-500 font-bold"
                                                            value={m.usedQuantity}
                                                            onChange={(e) => updateMaterialEntry(idx, "usedQuantity", e.target.value)}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="w-28">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Cost</label>
                                                        <div className="input-field w-full bg-black/20 font-black text-primary text-xs flex items-center">{formatCurrency(m.cost)}</div>
                                                    </div>
                                                    <div className="w-24 border-l border-border pl-4">
                                                        <label className="text-[10px] text-foreground-muted uppercase mb-1 block">Auto Left</label>
                                                        <input
                                                            type="number"
                                                            className="input-field w-full text-amber-500 font-bold bg-foreground/5 cursor-not-allowed"
                                                            value={m.leftQuantity}
                                                            readOnly
                                                        />
                                                        <p className="text-[9px] text-foreground-muted mt-1 truncate">Avail: {m.availableQuantity}</p>
                                                    </div>
                                                    <button type="button" onClick={() => removeMaterialEntry(idx)} className="p-3 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-foreground transition-colors">
                                                        <FaTrash />
                                                    </button>
                                                </div>
                                            ))}
                                            {materialEntries.length === 0 && (
                                                <p className="text-sm text-foreground-muted italic text-center py-4 bg-foreground/5 rounded-xl border border-dashed border-border">No materials trackable. Add one manually or select a project with materials.</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Image Upload */}
                                    <div>
                                        <label className="block text-xs font-bold text-foreground-muted uppercase tracking-widest mb-2">
                                            <FaImage className="inline mr-2" /> Site Picture (Proof)
                                        </label>
                                        <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center hover:border-primary/50 transition-colors bg-foreground/5">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                capture="environment"
                                                onChange={handleImageUpload}
                                                className="hidden"
                                                id="proof-upload"
                                            />
                                            <label htmlFor="proof-upload" className="cursor-pointer flex flex-col items-center justify-center space-y-3">
                                                {proofImage ? (
                                                    <img src={proofImage} alt="Site Proof" className="max-h-48 rounded-lg object-cover shadow-lg" />
                                                ) : (
                                                    <>
                                                        <div className="w-16 h-16 rounded-full bg-foreground/5 flex items-center justify-center text-primary text-2xl">
                                                            <FaImage />
                                                        </div>
                                                        <span className="text-sm font-bold text-primary italic">Capture or select site photo for proof</span>
                                                    </>
                                                )}
                                            </label>
                                        </div>
                                    </div>

                                    <button type="submit" disabled={loading} className="btn btn-primary w-full py-4 text-lg font-black uppercase tracking-widest shadow-xl shadow-primary/20">
                                        {loading ? "Saving Progress..." : <><FaCheckCircle className="inline mr-2" /> Save Daily Track</>}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                )}

                {/* LOG HISTORY SECTION */}
                <div className={`${isClient ? "" : "lg:col-span-1"} space-y-6`}>
                    <div className="card border-border bg-card p-6 md:p-8 h-full min-h-[500px]">
                        <h2 className="text-xl font-bold flex items-center gap-2 mb-6 border-b border-border pb-4">
                            <FaHistory className="text-primary" /> Recent Tracking
                        </h2>

                        {!selectedProject ? (
                            <div className="text-center py-10 opacity-50">
                                <FaListAlt className="text-4xl mx-auto mb-3" />
                                <p className="text-sm font-bold uppercase tracking-widest">Select project to view logs</p>
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="text-center py-10 opacity-50 text-emerald-500">
                                <FaCheckCircle className="text-4xl mx-auto mb-3" />
                                <p className="text-sm font-bold uppercase tracking-widest">No logs recorded yet</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Filter & View Toggle Controls */}
                                <div className="flex flex-col gap-4 mb-6 bg-foreground/5 p-4 rounded-2xl border border-border">
                                    <div className="flex items-center justify-between">
                                        <div className="flex bg-black/40 p-1 rounded-xl">
                                            <button
                                                type="button"
                                                onClick={() => setViewMode("card")}
                                                className={`p-2 rounded-lg transition-all ${viewMode === "card" ? "bg-primary text-foreground shadow-lg" : "text-foreground-muted hover:text-foreground"}`}
                                                title="Card View"
                                            >
                                                <FaThLarge size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setViewMode("list")}
                                                className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-primary text-foreground shadow-lg" : "text-foreground-muted hover:text-foreground"}`}
                                                title="List View"
                                            >
                                                <FaList size={14} />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <FaFilter className="text-primary text-xs" />
                                            <span className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Filter Logs</span>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <input
                                            type="date"
                                            className="input-field w-full text-xs py-2 bg-black/20"
                                            value={filterDate}
                                            onChange={(e) => setFilterDate(e.target.value)}
                                        />
                                        {filterDate && (
                                            <button
                                                onClick={() => setFilterDate("")}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-rose-500"
                                            >
                                                <FaTimes size={10} />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="overflow-y-auto pr-2 max-h-[600px] pb-10 custom-scrollbar">
                                    {logs
                                        .filter(log => {
                                            if (!filterDate) return true;
                                            if (!log.date) return false;
                                            const d = new Date(log.date);
                                            const localStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                                            return localStr === filterDate;
                                        })
                                        .map((log) => (
                                            viewMode === "card" ? (
                                                <div
                                                    key={log._id}
                                                    onClick={() => setSelectedLog(log)}
                                                    className="bg-foreground/5 rounded-2xl p-4 border border-border cursor-pointer group hover:border-primary/50 hover:bg-foreground/5 transition-all shadow-md mb-4"
                                                >
                                                    <div className="flex justify-between items-start mb-3">
                                                        <div>
                                                            <p className="text-sm font-black text-primary">{new Date(log.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                                                            <p className="text-[9px] text-foreground-muted mt-0.5 uppercase font-bold tracking-wider">By {log.user?.name || "Member"}</p>
                                                        </div>
                                                        {log.proofImage && (
                                                            <img src={log.proofImage} alt="proof" className="w-12 h-12 rounded-lg object-cover border border-border ml-2 shadow-sm" />
                                                        )}
                                                    </div>

                                                    <div className="space-y-2 mt-2">
                                                        {log.materials && log.materials.slice(0, 2).map((m, idx) => (
                                                            <div key={idx} className="flex justify-between text-xs bg-black/20 p-2 rounded-lg items-center">
                                                                <div className="flex flex-col">
                                                                    <span className="font-bold truncate max-w-[80px]">{m.materialName}</span>
                                                                    <span className="text-[9px] text-foreground-muted">{m.usedQuantity} {m.unit}</span>
                                                                </div>
                                                                <div className="text-right">
                                                                    <span className="text-emerald-500 font-bold block">{formatCurrency(m.cost)}</span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {log.materials?.length > 2 && (
                                                            <p className="text-[9px] text-center text-foreground-muted italic pt-1">+{log.materials.length - 2} more materials</p>
                                                        )}
                                                        <div className="pt-2 border-t border-border flex justify-between items-center px-1">
                                                            <span className="text-[9px] font-bold text-foreground-muted uppercase tracking-widest">Daily Cost</span>
                                                            <span className="text-xs font-black text-primary">{formatCurrency(log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div
                                                    key={log._id}
                                                    onClick={() => setSelectedLog(log)}
                                                    className="bg-foreground/5 rounded-xl p-3 border border-border cursor-pointer flex items-center justify-between hover:border-primary/50 hover:bg-foreground/5 transition-all mb-3 group"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex flex-col items-center justify-center text-primary group-hover:bg-primary/20 transition-colors">
                                                            <span className="text-xs font-black leading-none">{new Date(log.date).getDate()}</span>
                                                            <span className="text-[8px] font-bold uppercase">{new Date(log.date).toLocaleString('default', { month: 'short' })}</span>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                                                                {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </p>
                                                            <p className="text-[9px] text-foreground-muted uppercase tracking-tighter">By {log.user?.name || "Member"}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs font-black text-primary">{formatCurrency(log.materials?.reduce((s, x) => s + (x.cost || 0), 0) || 0)}</p>
                                                        <p className="text-[8px] text-foreground-muted">{log.materials?.length || 0} Materials</p>
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    {logs.filter(log => {
                                        if (!filterDate) return true;
                                        if (!log.date) return false;
                                        const d = new Date(log.date);
                                        const localStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                                        return localStr === filterDate;
                                    }).length === 0 && (
                                            <div className="text-center py-10 opacity-50">
                                                <FaFilter className="text-2xl mx-auto mb-2 text-primary/50" />
                                                <p className="text-[10px] font-black uppercase tracking-widest">No logs found for this date</p>
                                            </div>
                                        )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* LOG DETAILS MODAL */}
            {selectedLog && (
                <div className="fixed inset-0 bg-background/90 backdrop-blur-2xl z-[9999] flex items-center justify-center p-4 animate-fade-in">
                    <div className="card max-w-2xl w-full p-0 overflow-hidden shadow-2xl animate-scale-in border-border bg-card max-h-[90vh] flex flex-col">
                        <div className="relative h-40 bg-gradient-to-br from-primary/80 to-primary flex items-end p-8 shrink-0">
                            <button onClick={() => setSelectedLog(null)} className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-foreground flex items-center justify-center transition-all z-10 backdrop-blur-md">
                                <FaTimes />
                            </button>
                            <div className="relative z-10">
                                <h2 className="text-3xl font-black text-foreground tracking-tighter uppercase">Tracking Details</h2>
                                <p className="text-foreground/80 font-bold uppercase tracking-widest text-xs mt-1">
                                    {new Date(selectedLog.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at {new Date(selectedLog.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>

                        <div className="p-8 space-y-8 overflow-y-auto">
                            {selectedLog.notes && (
                                <section>
                                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Remarks</p>
                                    <div className="bg-foreground/5 p-5 rounded-2xl border border-border text-gray-300 italic text-sm">
                                        "{selectedLog.notes}"
                                    </div>
                                </section>
                            )}

                            {/* Section: Feedback Display (Always visible if exists) */}
                            {(selectedLog.feedback || selectedLog.rating) && (
                                <section className="p-6 bg-amber-500/5 border border-amber-500/10 rounded-2xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                                        <FaQuoteLeft size={48} />
                                    </div>
                                    <div className="flex items-center justify-between mb-4">
                                        <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-2">
                                            <FaStar size={10} /> Client Evaluation
                                        </p>
                                        <div className="flex gap-1">
                                            {[...Array(5)].map((_, i) => (
                                                <FaStar key={i} size={10} className={i < selectedLog.rating ? "text-amber-500" : "text-gray-700"} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-gray-300 text-sm leading-relaxed font-medium italic">
                                        "{selectedLog.feedback || "Standard approval protocol met."}"
                                    </p>
                                </section>
                            )}

                            {/* Section: Client Feedback Form (Only for Client) */}
                            {(selectedProject?.client?._id === user?._id || selectedProject?.client === user?._id) && !selectedLog.feedback && (
                                <section>
                                    <ClientFeedback
                                        type="log"
                                        id={selectedLog._id}
                                        onSuccess={() => {
                                            fetchLogs(selectedProject._id);
                                        }}
                                    />
                                </section>
                            )}

                            <section>
                                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3">Material & Cost Breakdown</p>
                                <div className="bg-foreground/5 rounded-2xl border border-border overflow-hidden">
                                    <table className="w-full text-sm">
                                        <thead className="bg-black/40 text-[10px] uppercase text-foreground-muted font-black tracking-widest">
                                            <tr>
                                                <th className="px-5 py-4 text-left">Material</th>
                                                <th className="px-5 py-4 text-right">Used</th>
                                                <th className="px-5 py-4 text-right">Price</th>
                                                <th className="px-5 py-4 text-right">Cost</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {selectedLog.materials.map((m, i) => (
                                                <tr key={i} className="hover:bg-foreground/5 transition-colors">
                                                    <td className="px-5 py-4 font-bold">{m.materialName}</td>
                                                    <td className="px-5 py-4 text-right text-emerald-400 font-bold">{m.usedQuantity} <span className="text-[10px] opacity-60 uppercase">{m.unit}</span></td>
                                                    <td className="px-5 py-4 text-right text-foreground-muted text-xs">{formatCurrency(m.unitPrice)}</td>
                                                    <td className="px-5 py-4 text-right text-primary font-black">{formatCurrency(m.cost)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot className="bg-primary/10 font-black">
                                            <tr>
                                                <td colSpan="3" className="px-5 py-5 text-right uppercase tracking-wider text-[10px] text-primary">Daily Total Cost</td>
                                                <td className="px-5 py-5 text-right text-primary text-xl font-black">{formatCurrency(selectedLog.materials.reduce((s, x) => s + (x.cost || 0), 0))}</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </section>

                            {selectedLog.proofImage && (
                                <section>
                                    <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <FaImage className="text-primary" /> Visual Proof
                                    </p>
                                    <div className="rounded-2xl overflow-hidden border border-border shadow-2xl">
                                        <img src={selectedLog.proofImage} alt="Site Photo" className="w-full h-auto max-h-[50vh] object-cover" />
                                    </div>
                                </section>
                            )}
                        </div>

                        <div className="p-8 bg-black/20 border-t border-border flex gap-4 shrink-0">
                            <button onClick={() => setSelectedLog(null)} className="btn btn-primary w-full py-4 font-black uppercase tracking-widest text-sm shadow-xl shadow-primary/20">Close Panel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DailyTracking;
