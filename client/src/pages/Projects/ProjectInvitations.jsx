import React, { useState, useEffect } from "react";
import {
    FaCheck, FaTimes, FaUserPlus, FaHardHat, FaClock, FaInfoCircle,
    FaGlobe, FaCheckCircle, FaExclamationTriangle, FaThLarge, FaList,
    FaChevronDown, FaChevronUp, FaMapMarkerAlt, FaMoneyBillWave, FaHistory
} from "react-icons/fa";
import { getUserInvitations, respondToInvitation, markNotificationsRead } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

const ProjectInvitations = () => {
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [viewMode, setViewMode] = useState("list");
    const [expandedId, setExpandedId] = useState(null);

    const fetchInvitations = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await getUserInvitations(token);
            // Sort by status: Pending first
            const sorted = (res.invitations || []).sort((a, b) => {
                if (a.status === 'Pending' && b.status !== 'Pending') return -1;
                if (a.status !== 'Pending' && b.status === 'Pending') return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });
            setInvitations(sorted);
        } catch (err) {
            setError("Failed to load your project invitations.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInvitations();
    }, []);

    const handleAction = async (id, status) => {
        try {
            const token = localStorage.getItem("token");
            await respondToInvitation(token, id, status);
            setSuccess(`Successfully ${status.toLowerCase()} project invitation.`);

            // Refresh local state to show updated status while staying on page
            setInvitations(prev => prev.map(inv => inv._id === id ? { ...inv, status } : inv));

            if (status === "Accepted") {
                // Resolved without hard reload for smooth continuous approvals
            }
        } catch (err) {
            setError(`Failed to process invitation.`);
        }
    };

    const handleMarkReadAll = async () => {
        try {
            const token = localStorage.getItem("token");
            await markNotificationsRead(token);
            setSuccess("All alerts and invites marked as seen.");
            window.dispatchEvent(new Event('notificationUpdated'));
            fetchInvitations();
        } catch (err) {
            setError("Failed to mark all as read.");
        }
    };

    const pendingInvites = invitations.filter(i => i.status === "Pending");
    const historyInvites = invitations.filter(i => i.status !== "Pending");

    if (loading) return <Loading message="Retrieving collaboration history..." />;

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-12 pb-24 page-container animate-in fade-in duration-600">
            {error && <ErrorNotification message={error} onClose={() => setError("")} />}
            {success && <SuccessNotification message={success} onClose={() => setSuccess("")} />}

            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-border">
                <div>
                    <div className="flex items-center gap-3 text-primary mb-3">
                        <FaUserPlus className="animate-pulse" size={20} />
                        <span className="text-[10px] font-black uppercase tracking-[0.4em]">Collaboration Desk</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter italic">
                        The <span className="text-primary italic">Portal</span>
                    </h1>
                    <p className="text-foreground-muted mt-2 font-medium max-w-xl italic">
                        Access and manage your project gateways. Active requests grant you full site authority upon confirmation.
                    </p>
                </div>
                
                <div className="flex flex-col sm:flex-row items-center gap-6">
                    <button 
                        onClick={handleMarkReadAll}
                        className="flex items-center gap-2 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-primary hover:text-foreground transition-all border border-primary/20 rounded-2xl bg-primary/5 hover:bg-primary/10"
                    >
                        Mark All Read <FaCheck size={10} />
                    </button>

                    <div className="flex gap-4">
                        <div className="bg-primary/10 border border-primary/20 px-6 py-4 rounded-3xl flex items-center gap-4">
                            <span className="text-4xl font-black text-primary">{pendingInvites.length}</span>
                            <div className="text-[9px] font-black uppercase tracking-widest leading-none">
                                Action<br />Required
                            </div>
                        </div>
                        {historyInvites.length > 0 && (
                            <div className="bg-foreground/5 border border-border px-6 py-4 rounded-3xl flex items-center gap-4 opacity-50">
                                <span className="text-2xl font-black text-foreground-muted">{historyInvites.length}</span>
                                <div className="text-[9px] font-black uppercase tracking-widest leading-none">
                                    Resolved<br />Records
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* View Toggle */}
            <div className="flex justify-end mb-4 pr-1">
                <div className="bg-foreground/5 p-1 rounded-xl border border-border flex">
                    <button onClick={() => setViewMode("grid")} className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}><FaThLarge size={14} /></button>
                    <button onClick={() => setViewMode("list")} className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-primary text-foreground shadow-lg' : 'text-foreground-muted hover:text-foreground'}`}><FaList size={14} /></button>
                </div>
            </div>

            {/* SECTION: PENDING */}
            <section className="space-y-6">
                <h2 className="text-xl font-black uppercase tracking-widest flex items-center gap-3 italic">
                    <span className="w-8 h-px bg-primary/30"></span>
                    Active <span className="text-primary italic">Requests</span>
                </h2>

                {pendingInvites.length === 0 ? (
                    <div className="p-12 card bg-card border-dashed border-border rounded-[40px] text-center">
                        <p className="text-foreground-muted font-bold text-sm uppercase tracking-widest italic opacity-50">No pending action items.</p>
                    </div>
                ) : (
                    <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 gap-8" : "space-y-4"}>
                        {pendingInvites.map((inv, idx) => renderInvite(inv, viewMode, expandedId, setExpandedId, handleAction, idx))}
                    </div>
                )}
            </section>

            {/* SECTION: HISTORY */}
            {historyInvites.length > 0 && (
                <section className="space-y-6 pt-12 border-t border-border">
                    <h2 className="text-xl font-black uppercase tracking-widest flex items-center gap-3 italic text-foreground-muted">
                        <FaHistory size={16} /> Resolution History
                    </h2>
                    <div className="space-y-4">
                        {historyInvites.map((inv, idx) => (
                            <div 
                                key={inv._id} 
                                className="card p-5 flex items-center gap-6 bg-foreground/5 border-border opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all rounded-[24px] animate-in fade-in slide-in-from-right-2 duration-500 fill-mode-both"
                                style={{ animationDelay: `${Math.min(idx * 30 + 300, 800)}ms` }}
                            >
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${inv.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                                    {inv.status === 'Accepted' ? <FaCheckCircle size={18} /> : <FaTimes size={18} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-bold text-gray-300 uppercase tracking-tight truncate">{inv.projectId?.title}</h3>
                                    <p className="text-[10px] font-bold text-foreground-muted flex items-center gap-3 mt-1">
                                        <span className="uppercase tracking-widest">{inv.role?.replace('_', ' ')}</span>
                                        <span className="w-1 h-1 rounded-full bg-foreground-muted"></span>
                                        <span>Resolved on {new Date(inv.updatedAt || inv.createdAt).toLocaleDateString()}</span>
                                    </p>
                                </div>
                                <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.2em] border ${inv.status === 'Accepted' ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/10' : 'bg-rose-500/5 text-rose-500 border-rose-500/10'}`}>
                                    {inv.status}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <footer className="pt-20 text-center opacity-30 select-none">
                <p className="text-[8px] font-black uppercase tracking-[1em] text-foreground-muted">BuildMate Registry Protocol v.2.1</p>
            </footer>
        </div>
    );
};

// Helper for rendering invites to keep main component clean
const renderInvite = (inv, viewMode, expandedId, setExpandedId, handleAction, index) => {
    const isExpanded = expandedId === inv._id;

    if (viewMode === 'grid') {
        return (
            <div 
                key={inv._id} 
                className="card group p-0 overflow-hidden bg-[#151515] border-border hover:border-primary/40 transition-all rounded-[32px] shadow-2xl relative animate-in fade-in slide-in-from-bottom-4 duration-600 fill-mode-both"
                style={{ animationDelay: `${index * 60 + 100}ms` }}
            >
                <div className="p-8 pb-4">
                    <div className="flex justify-between items-start mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/5 shadow-inner">
                            <FaHardHat size={28} />
                        </div>
                        <div className="text-[9px] font-black bg-foreground/5 text-foreground-muted px-3 py-1.5 rounded-xl uppercase tracking-widest">
                            Received {new Date(inv.createdAt).toLocaleDateString()}
                        </div>
                    </div>
                    <h3 className="text-2xl font-black text-foreground uppercase tracking-tighter mb-2 group-hover:text-primary transition-colors">
                        {inv.projectId?.title || "Project Space"}
                    </h3>
                    <p className="text-sm text-foreground-muted mb-6 font-medium line-clamp-3 leading-relaxed italic">
                        "{inv.projectId?.description || "Initial site briefing waiting... "}"
                    </p>
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-neutral-800/30 p-4 rounded-2xl border border-border">
                            <p className="text-[8px] font-black text-foreground-muted uppercase tracking-widest mb-1">Position</p>
                            <p className="text-xs font-bold text-amber-500 uppercase">{inv.role?.replace('_', ' ')}</p>
                        </div>
                        <div className="bg-neutral-800/30 p-4 rounded-2xl border border-border">
                            <p className="text-[8px] font-black text-foreground-muted uppercase tracking-widest mb-1">Zone</p>
                            <p className="text-xs font-black text-blue-400 uppercase italic truncate">{inv.projectId?.location || "Unspecified"}</p>
                        </div>
                    </div>
                </div>
                <div className="p-4 bg-foreground/5 border-t border-border flex gap-4">
                    <button onClick={() => handleAction(inv._id, "Accepted")} className="flex-1 btn btn-primary py-4 text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2">Confirm Gateway</button>
                    <button onClick={() => handleAction(inv._id, "Rejected")} className="bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-foreground px-6 py-4 rounded-2xl transition-all border border-rose-500/20"><FaTimes size={14} /></button>
                </div>
            </div>
        );
    }

    return (
        <div key={inv._id} className="group transition-all">
            <div
                onClick={() => setExpandedId(isExpanded ? null : inv._id)}
                className={`card p-5 flex flex-col sm:flex-row items-center gap-6 bg-[#151515] border-border hover:border-primary/40 cursor-pointer transition-all rounded-[24px] animate-in fade-in slide-in-from-left-4 duration-600 fill-mode-both ${isExpanded ? 'border-primary/30 shadow-xl shadow-primary/5' : ''}`}
                style={{ animationDelay: `${index * 40 + 100}ms` }}
            >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/5">
                    <FaHardHat size={20} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-center gap-3">
                        <h3 className="text-lg font-black text-foreground uppercase tracking-tight truncate group-hover:text-primary transition-colors">
                            {inv.projectId?.title}
                        </h3>
                        {isExpanded ? <FaChevronUp size={10} className="text-primary/60" /> : <FaChevronDown size={10} className="text-gray-700" />}
                    </div>
                    <div className="flex items-center gap-4 mt-1.5">
                        <span className="text-[10px] font-bold text-foreground-muted uppercase flex items-center gap-1.5"><FaClock className="text-primary/40" /> {new Date(inv.createdAt).toLocaleDateString()}</span>
                        <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2 py-0.5 rounded italic">{inv.role?.replace('_', ' ')}</span>
                    </div>
                </div>
                <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                    <button onClick={() => handleAction(inv._id, "Accepted")} className="btn btn-primary px-8 py-3.5 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 active:scale-95 transition-all">Confirm</button>
                    <button onClick={() => handleAction(inv._id, "Rejected")} className="p-3.5 bg-foreground/5 hover:bg-rose-500/10 text-foreground-muted hover:text-rose-500 rounded-xl border border-border transition-all active:scale-95"><FaTimes size={16} /></button>
                </div>
            </div>
            {isExpanded && (
                <div className="mx-6 px-8 py-6 bg-foreground/5 border-x border-b border-primary/10 rounded-b-[24px] -mt-5 pt-10 animate-fade-in-down shadow-2xl relative">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-4">
                            <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] italic leading-none">Briefing</p>
                            <p className="text-foreground-muted text-sm leading-relaxed font-medium italic">"{inv.projectId?.description || "No strategic overview provided."}"</p>
                        </div>
                        <div className="space-y-4 p-5 rounded-2xl bg-foreground/5 border border-border shadow-inner">
                            <div className="flex items-center gap-3">
                                <FaMapMarkerAlt className="text-primary/50" />
                                <div className="min-w-0">
                                    <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1">Site</p>
                                    <p className="text-[11px] font-bold text-gray-300 truncate">{inv.projectId?.location || "Central Hub"}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <FaMoneyBillWave className="text-primary/50" />
                                <div className="min-w-0">
                                    <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1">Fiscal</p>
                                    <p className="text-[11px] font-bold text-gray-300 font-mono">NPR {inv.projectId?.budget?.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ProjectInvitations;
