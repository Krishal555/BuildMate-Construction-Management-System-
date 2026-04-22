import React, { useEffect, useState, useContext, useCallback } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjectById } from "../../services/dashboardService";
import Loading from "../../components/ui/loading/loading.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import Reports from "../Reports/Reports.jsx";
import MaterialTracker from "../MaterialTracker/MaterialTracker.jsx";
import DailyTracking from "./DailyTracking.jsx";
import Receipts from "../PurchaseRequests/Receipts.jsx";
import Blueprints from "./Blueprints.jsx";
import ProjectChat from "./ProjectChat.jsx";

// Lifecycle Modules
import LegalDocVerification from "./lifecycle/LegalDocVerification.jsx";
import SiteSurveyModule from "./lifecycle/SiteSurvey.jsx";
import DesignPermitModule from "./lifecycle/DesignPermit.jsx";
import BOQEstimator from "./lifecycle/BOQEstimator.jsx";
import StageInspection from "./lifecycle/StageInspection.jsx";
import ProjectCompletion from "./lifecycle/ProjectCompletion.jsx";

import {
    FaProjectDiagram, FaFileAlt, FaBox, FaHistory, FaReceipt, FaInfoCircle,
    FaCalendarAlt, FaMoneyBillWave, FaMapMarkerAlt, FaUserTie, FaUserCog,
    FaUsers, FaEdit, FaDraftingCompass, FaClock, FaCheckCircle, FaHourglassHalf,
    FaFileContract, FaRulerCombined, FaCalculator, FaClipboardCheck, FaAward, FaStream,
    FaHardHat
} from "react-icons/fa";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix Leaflet marker icons issue in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const ProjectDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const { viewProfile } = useUserProfile();
    const { setBreadcrumbName } = useOutletContext() || {};

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("overview");

    const fetchProject = useCallback(async () => {
        try {
            const token = localStorage.getItem("token");
            const data = await getProjectById(token, id);
            if (data?.success === false) {
                setError(data.message || "Project not found.");
            } else if (data?.data) {
                setProject(data.data);
            } else if (data) {
                // Compatibility fallback
                setProject(data.project || data);
            } else {
                setError("Project not found.");
            }
        } catch (err) {
            setError("Failed to load project details.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    const { search } = React.useMemo(() => ({ search: window.location.search }), [window.location.search]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const t = params.get("tab");
        const validTabs = ["overview", "lifecycle", "collaboration", "legal", "survey", "design", "boq", "inspection", "completion", "reports", "materials", "tracking", "blueprints", "receipts"];
        if (t && validTabs.includes(t)) {
            setActiveTab(t);
        }
    }, [window.location.search]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    // Auto-refresh on notification events (e.g. after a project update)
    useEffect(() => {
        const handleRefresh = () => fetchProject();
        window.addEventListener("notificationUpdated", handleRefresh);
        return () => window.removeEventListener("notificationUpdated", handleRefresh);
    }, [fetchProject]);

    useEffect(() => {
        if (project && setBreadcrumbName) {
            setBreadcrumbName(project.title);
        }
        return () => {
            if (setBreadcrumbName) setBreadcrumbName(null);
        };
    }, [project, setBreadcrumbName]);

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-10">
                {/* Header Skeleton */}
                <div className="bg-card border border-border rounded-2xl p-8 space-y-6">
                    <div className="flex flex-col md:flex-row justify-between gap-6">
                        <div className="space-y-4 flex-1">
                            <Skeleton className="w-24 h-6 rounded-full" />
                            <Skeleton className="w-3/4 h-12" />
                            <Skeleton className="w-full h-20" />
                        </div>
                        <Skeleton className="w-32 h-12 rounded-xl" />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-border">
                        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-2 space-y-8">
                        <Skeleton className="w-full h-64 rounded-2xl" />
                        <Skeleton className="w-full h-96 rounded-2xl" />
                    </div>
                    <div className="space-y-8">
                        <Skeleton className="w-full h-48 rounded-2xl" />
                        <Skeleton className="w-full h-48 rounded-2xl" />
                    </div>
                </div>
            </div>
        );
    }

    if (error) return <div className="p-8"><ErrorNotification message={error} onClose={() => navigate("/dashboard/projects")} /></div>;
    if (!project) return null;

    const tabs = [
        { id: "overview", label: "Overview", icon: <FaInfoCircle /> },
        { id: "lifecycle", label: "Lifecycle", icon: <FaStream /> },
        { id: "collaboration", label: "Collaboration", icon: <FaClock /> },
        { id: "legal", label: "Legal Docs", icon: <FaFileContract /> },
        { id: "survey", label: "Site Survey", icon: <FaRulerCombined /> },
        { id: "design", label: "Design & Permit", icon: <FaDraftingCompass /> },
        { id: "boq", label: "BOQ / Costing", icon: <FaCalculator /> },
        { id: "inspection", label: "Inspections", icon: <FaClipboardCheck /> },
        { id: "completion", label: "Completion", icon: <FaAward /> },
        { id: "reports", label: "Reports", icon: <FaFileAlt /> },
        { id: "materials", label: "Materials", icon: <FaBox /> },
        { id: "tracking", label: "Daily Tracking", icon: <FaHistory /> },
        { id: "blueprints", label: "Documents & Vault", icon: <FaDraftingCompass /> },
        { id: "receipts", label: "Receipts", icon: <FaReceipt /> },
    ];

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "active":
            case "in progress": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
            case "completed": return "text-blue-500 bg-blue-500/10 border-blue-500/20";
            case "planned": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
            default: return "text-foreground-muted bg-foreground/5 border-border";
        }
    };

    const isOwner = project.user?._id === user?._id || project.user === user?._id;
    const isPM = project.projectManager?._id === user?._id || project.projectManager === user?._id;
    const isClient = project.clients?.some(c => (c?._id || c) === user?._id);
    const isEngineer = project.engineers?.some(e => (e?._id || e) === user?._id);
    const isAdmin = user?.role === 'admin' || isOwner || isPM;

    const lastUpdated = project.updatedAt
        ? new Date(project.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : null;

    return (
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both" style={{ fontFamily: "'DM Sans', sans-serif" }}>


            {/* Project Header Card */}
            <header className="mb-10 animate-in zoom-in-95 duration-1000 delay-100 fill-mode-both">
                <div className="card p-0 overflow-hidden border-border bg-card shadow-2xl hover:shadow-primary/5 transition-all duration-700">
                    <div className="bg-gradient-to-r from-primary/20 via-primary/5 to-transparent p-6 sm:p-8 md:p-10 border-b border-border relative">
                        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                            <FaProjectDiagram size={120} />
                        </div>

                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
                            <div>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border mb-4 ${getStatusColor(project.status)}`}>
                                    <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></div>
                                    {project.status || "Active"}
                                </div>
                                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl font-black tracking-tighter text-foreground mb-4 leading-tight">
                                    {project.title}
                                </h1>
                                <p className="text-foreground-muted text-sm sm:text-lg max-w-3xl leading-relaxed italic border-l-2 border-primary/20 pl-4 sm:pl-6">
                                    "{project.description || "Project management workspace for construction tracking and resource allocation."}"
                                </p>
                                {lastUpdated && (
                                    <p className="mt-4 flex items-center gap-2 text-[10px] font-bold text-foreground-muted/60 uppercase tracking-widest">
                                        <FaClock className="text-primary/40" /> Last updated: {lastUpdated}
                                    </p>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4">
                                {isAdmin && (
                                    <button
                                        onClick={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                                        className="w-full sm:w-auto btn btn-secondary flex items-center justify-center gap-2 px-6 py-4 text-[10px] font-black uppercase tracking-widest border-border hover:border-primary/50"
                                    >
                                        <FaEdit /> Edit Project
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border bg-foreground/5 backdrop-blur-sm">
                        <div className="p-4 sm:p-6 md:p-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2 opacity-60">Financial Ceiling</p>
                            <p className="text-xl md:text-2xl font-black text-emerald-500 font-mono tracking-tighter italic">NPR {project.budget?.toLocaleString()}</p>
                        </div>
                        <div className="p-4 sm:p-6 md:p-8 text-center border-t sm:border-t-0 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2 opacity-60">Project Kickoff</p>
                            <p className="text-xl md:text-2xl font-black text-foreground tracking-tighter">{project.startDate ? new Date(project.startDate).toLocaleDateString() : 'TBD'}</p>
                        </div>
                        <div className="p-4 sm:p-6 md:p-8 text-center border-t lg:border-t-0 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2 opacity-60">Handover Goal</p>
                            <p className="text-xl md:text-2xl font-black text-foreground tracking-tighter">{project.endDate ? new Date(project.endDate).toLocaleDateString() : 'TBD'}</p>
                        </div>
                        <div className="p-4 sm:p-6 md:p-8 text-center border-t lg:border-t-0 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2 opacity-60">Operational Site</p>
                            <p className="text-xl md:text-2xl font-black text-primary truncate px-2 tracking-tighter">{project.location || "Managed Centrally"}</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="tab-bar mb-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-[700ms] fill-mode-both">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
                    >
                        <span className="shrink-0">{tab.icon}</span>
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-2 duration-300 min-h-[500px]">
                {activeTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-8">
                            <section className="card p-8 bg-card border-border">
                                <h2 className="text-xl font-black mb-6 flex items-center gap-3 uppercase tracking-wider">
                                    <FaInfoCircle className="text-primary" /> Project Information
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                                    <InfoItem icon={<FaCalendarAlt />} label="Timeline" value={
                                        <div className="space-y-1">
                                            <p className="text-sm">Kickoff: {project.startDate ? new Date(project.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</p>
                                            <p className="text-sm">Deadline: {project.endDate ? new Date(project.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</p>
                                        </div>
                                    } />
                                    <InfoItem icon={<FaMoneyBillWave />} label="Financials" value={`Total Budget: NPR ${project.budget?.toLocaleString()}`} />
                                    <InfoItem icon={<FaMapMarkerAlt />} label="Project Site" value={project.location || "Central Coordination Hub"} />
                                    <InfoItem icon={<FaProjectDiagram />} label="Ownership" value={`Created by ${project.user?.name || "Member Account"}`} />
                                </div>
                            </section>


                            <section className="card p-8 bg-card border-border">
                                <h2 className="text-xl font-black mb-6 flex items-center gap-3 uppercase tracking-wider">
                                    <FaUsers className="text-primary" /> Project Team
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {/* Clients List */}
                                    {project.clients && project.clients.length > 0 && project.clients.map(client => {
                                        const invite = project.invitations?.find(i => i.role === 'client' && i.email === client.email);
                                        const isAccepted = invite?.status === 'Accepted';
                                        return (
                                            <div key={client._id} className="p-5 rounded-2xl bg-foreground/5 border border-border space-y-2">
                                                <div className="flex items-center gap-2 text-foreground-muted text-[10px] font-black uppercase tracking-widest">
                                                    <FaUserTie className="text-primary" /> Client
                                                </div>
                                                <p
                                                    className="text-base font-bold text-foreground cursor-pointer hover:text-primary transition-colors"
                                                    onClick={() => viewProfile(client._id)}
                                                >
                                                    {client.name || 'Account Assigned'}
                                                </p>
                                                <span className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${isAccepted ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-500 bg-amber-500/10 border-amber-500/20'
                                                    }`}>
                                                    {isAccepted ? <><FaCheckCircle /> Confirmed</> : <><FaHourglassHalf /> Invite Pending</>}
                                                </span>
                                            </div>
                                        );
                                    })}

                                    {(!project.clients || project.clients.length === 0) && (
                                        <div className="p-5 rounded-2xl bg-foreground/5 border border-border space-y-2">
                                            <div className="flex items-center gap-2 text-foreground-muted text-[10px] font-black uppercase tracking-widest">
                                                <FaUserTie className="text-primary" /> Client
                                            </div>
                                            <p className="text-sm font-bold text-foreground-muted italic">No Clients Assigned</p>
                                        </div>
                                    )}

                                    {/* Project Manager */}
                                    <div className="p-5 rounded-2xl bg-foreground/5 border border-border space-y-2">
                                        <div className="flex items-center gap-2 text-foreground-muted text-[10px] font-black uppercase tracking-widest">
                                            <FaUserCog className="text-primary" /> Project Manager
                                        </div>
                                        <p
                                            className="text-base font-bold text-foreground cursor-pointer hover:text-primary transition-colors"
                                            onClick={() => viewProfile(project.projectManager?._id)}
                                        >
                                            {project.projectManager?.name || 'Not Assigned'}
                                        </p>
                                        {project.projectManager && (() => {
                                            const invite = project.invitations?.find(i => i.role === 'project_manager' && i.email === project.projectManager.email);
                                            const isAccepted = invite?.status === 'Accepted' || project.projectManager._id === project.user?._id;
                                            return (
                                                <span className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full border ${isAccepted ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-500 bg-amber-500/10 border-amber-500/20'
                                                    }`}>
                                                    {isAccepted ? <><FaCheckCircle /> Confirmed</> : <><FaHourglassHalf /> Invite Pending</>}
                                                </span>
                                            );
                                        })()}
                                    </div>
                                    {/* Engineers */}
                                    <div className="p-5 rounded-2xl bg-foreground/5 border border-border space-y-2">
                                        <div className="flex items-center gap-2 text-foreground-muted text-[10px] font-black uppercase tracking-widest">
                                            <FaUsers className="text-primary" /> Engineers
                                        </div>
                                        {project.engineers && project.engineers.length > 0 ? (
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {project.engineers.map(eng => {
                                                    const invite = project.invitations?.find(i => i.role === 'engineer' && i.email === eng.email);
                                                    const isAccepted = invite?.status === 'Accepted';
                                                    return (
                                                        <span
                                                            key={eng._id || eng}
                                                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-tight flex items-center gap-1 cursor-pointer transition-all ${isAccepted ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-primary/5 text-foreground-muted border-border'}`}
                                                            onClick={() => viewProfile(eng._id || eng)}
                                                            title={isAccepted ? "Invitation Accepted" : "Invitation Pending"}
                                                        >
                                                            {isAccepted ? <FaCheckCircle size={8} /> : <FaHourglassHalf size={8} />} {eng.name || 'Engineer'}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <p className="text-sm font-bold text-foreground-muted">No Engineers Assigned</p>
                                        )}
                                    </div>

                                    {/* Assigned Contractors */}
                                    {(() => {
                                        const contractors = project.assignedContractors || (project.assignedContractor ? [project.assignedContractor] : []);
                                        return (
                                            <div className="col-span-1 sm:col-span-2 lg:col-span-3 space-y-4">
                                                <div className="flex items-center justify-between px-2">
                                                    <div className="flex items-center gap-3 text-primary text-xs font-black uppercase tracking-[0.2em]">
                                                        <FaHardHat className="animate-bounce" /> Assigned Execution Partners
                                                    </div>
                                                    {contractors.length > 0 && (
                                                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-sm shadow-emerald-500/10">
                                                            {contractors.length} Verified Partners ✅
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="grid grid-cols-1 gap-4">
                                                    {contractors.length > 0 ? contractors.map((contractor, idx) => (
                                                        <div key={contractor._id || idx} className="p-6 rounded-3xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 hover:border-primary/40 transition-all duration-500 group">
                                                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                                                                <div className="flex items-center gap-5">
                                                                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-black shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-500 overflow-hidden ${contractor.profilePicture ? 'bg-transparent border border-border' : 'bg-primary text-white'}`}>
                                                                        {contractor.profilePicture ? (
                                                                            <img src={contractor.profilePicture} alt={contractor.name} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            contractor.name?.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase()
                                                                        )}
                                                                    </div>
                                                                    <div>
                                                                        <p
                                                                            className="text-xl font-black text-foreground tracking-tight cursor-pointer hover:text-primary transition-colors"
                                                                            onClick={() => viewProfile(contractor._id)}
                                                                        >
                                                                            {contractor.name}
                                                                        </p>
                                                                        <div className="flex items-center gap-2 mt-0.5">
                                                                            <p className="text-[10px] text-foreground-muted font-black uppercase tracking-widest opacity-70">{contractor.profile?.type || contractor.type || "Expert Contractor"}</p>
                                                                            <span className="w-1 h-1 rounded-full bg-foreground-muted/30" />
                                                                            <p className="text-[10px] text-emerald-500 font-black uppercase tracking-widest">Verified Compliance</p>
                                                                            <span className="w-1 h-1 rounded-full bg-foreground-muted/30" />
                                                                            {(() => {
                                                                                const invite = project.invitations?.find(i => i.role === 'contractor' && i.email === contractor.email);
                                                                                const isAccepted = invite?.status === 'Accepted';
                                                                                return (
                                                                                    <span className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${isAccepted ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-500 bg-amber-500/10 border-amber-500/20'}`}>
                                                                                        {isAccepted ? <><FaCheckCircle /> Confirmed</> : <><FaHourglassHalf /> Invite Pending</>}
                                                                                    </span>
                                                                                );
                                                                            })()}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="grid grid-cols-3 gap-6 sm:gap-10">
                                                                    <div className="text-center">
                                                                        <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 opacity-60">Client Rating</p>
                                                                        <p className="text-base font-black text-amber-500 flex items-center justify-center gap-1 group-hover:scale-110 transition-transform">★ {contractor.profile?.rating || contractor.rating || "5.0"}</p>
                                                                    </div>
                                                                    <div className="text-center">
                                                                        <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 opacity-60">Market Exp.</p>
                                                                        <p className="text-base font-black text-foreground group-hover:scale-110 transition-transform">{contractor.profile?.experienceYears || contractor.experienceYears || 0}Y</p>
                                                                    </div>
                                                                    <div className="text-center">
                                                                        <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 opacity-60">Reliability</p>
                                                                        <p className="text-base font-black text-emerald-500 group-hover:scale-110 transition-transform">{contractor.profile?.onTimePercent || contractor.onTimePercent || 100}%</p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )) : (
                                                        <div className="p-8 rounded-3xl bg-foreground/5 border border-dashed border-border text-center">
                                                            <p className="text-sm font-bold text-foreground-muted/60 italic">Strategic Partnering Pending</p>
                                                            {isAdmin && (
                                                                <button
                                                                    onClick={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                                                                    className="mt-3 mx-auto text-[11px] font-black text-primary uppercase tracking-[0.15em] hover:tracking-[0.2em] transition-all flex items-center gap-2 justify-center"
                                                                >
                                                                    Assign Qualified Contractors <span className="text-lg">→</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>

                            </section>

                            <section className="card p-8 bg-card border-border">
                                <h2 className="text-xl font-black mb-6 uppercase tracking-wider">Scope & Instructions</h2>
                                <p className="text-foreground-muted leading-relaxed">
                                    {project.description || "No specific scope of work has been detailed for this project yet. Please coordinate with the project manager for task-specific instructions."}
                                </p>
                            </section>

                            <section className="card p-8 bg-card border-border">
                                <Blueprints
                                    projectId={id}
                                    canUpload={user?.role === "engineer" || user?.role === "admin" || project.projectManager?._id === user?._id || project.user?._id === user?._id}
                                    isAdmin={user?.role === "admin"}
                                />
                            </section>
                        </div>

                        <div className="space-y-8">
                            <div className="card p-8 bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                                <h3 className="font-black uppercase tracking-widest text-xs mb-4 text-primary">Quick Actions</h3>
                                <div className="space-y-4">
                                    <button
                                        onClick={() => setActiveTab('tracking')}
                                        className="w-full btn btn-primary py-4 font-black uppercase tracking-widest text-[10px]"
                                    >
                                        {isClient ? "View Site Monitoring" : "Log Daily Progress"}
                                    </button>
                                    <button onClick={() => setActiveTab('materials')} className="w-full btn btn-secondary py-4 font-black uppercase tracking-widest text-[10px]">
                                        {isClient ? "Monitor Resource Usage" : "View Inventory"}
                                    </button>
                                    <button onClick={() => setActiveTab('reports')} className="w-full border border-border hover:bg-foreground/5 py-4 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all">Download Reports</button>
                                </div>
                            </div>

                            <div className="card p-8 bg-gradient-to-br from-indigo-500/10 to-transparent border-indigo-500/20 mt-8">
                                <h3 className="font-black uppercase tracking-widest text-xs mb-4 text-indigo-400">Advanced Modules</h3>
                                <div className="space-y-4">
                                    <button onClick={() => navigate(`/dashboard/projects/${id}/gantt`)} className="w-full border border-indigo-500/30 hover:bg-indigo-500/10 text-indigo-300 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all">
                                        <FaProjectDiagram /> Gantt Timeline
                                    </button>
                                    <button onClick={() => navigate(`/dashboard/projects/${id}/cost`)} className="w-full border border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-300 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all">
                                        <FaMoneyBillWave /> BOQ Cost Estimator
                                    </button>
                                    <button onClick={() => navigate(`/dashboard/projects/${id}/risks`)} className="w-full border border-amber-500/30 hover:bg-amber-500/10 text-amber-300 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all">
                                        <FaProjectDiagram /> Risk Matrix Heatmap
                                    </button>
                                    <button onClick={() => navigate(`/dashboard/projects/${id}/heatmap`)} className="w-full border border-orange-500/30 hover:bg-orange-500/10 text-orange-400 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all">
                                        <FaHistory /> Activity Pulse Heatmap
                                    </button>
                                </div>
                            </div>

                            {project.latitude && project.longitude && (
                                <div className="card p-6 bg-card border-border animate-fade-in-up">
                                    <h3 className="font-black uppercase tracking-widest text-xs mb-4 text-primary flex items-center gap-2">
                                        <FaMapMarkerAlt /> Live Map
                                    </h3>
                                    <div className="h-[250px] w-full rounded-2xl overflow-hidden border border-border shadow-inner z-0 relative group">
                                        <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/20 pointer-events-none transition-colors z-10 rounded-2xl"></div>
                                        <MapContainer
                                            center={[project.latitude, project.longitude]}
                                            zoom={15}
                                            style={{ height: '100%', width: '100%', zIndex: 1 }}
                                        >
                                            <TileLayer
                                                url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                                                attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                                            />
                                            <Marker position={[project.latitude, project.longitude]} />
                                        </MapContainer>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
                {/* ── Lifecycle Modules ──────────────────────────── */}
                {activeTab === "lifecycle" && (
                    <LifecycleStepper project={project} onGoTo={setActiveTab} />
                )}
                {activeTab === "legal" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <LegalDocVerification projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}
                {activeTab === "survey" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SiteSurveyModule projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}
                {activeTab === "design" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <DesignPermitModule projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}
                {activeTab === "boq" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <BOQEstimator projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}
                {activeTab === "inspection" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <StageInspection projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}
                {activeTab === "completion" && (
                    <div className="card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <ProjectCompletion projectId={id} isAdmin={isAdmin} project={project} />
                    </div>
                )}

                {/* ── Existing Modules ───────────────────────────── */}
                {activeTab === "reports" && <Reports projectId={id} />}
                {activeTab === "materials" && (
                    <MaterialTracker
                        projectId={id}
                        highlightId={new URLSearchParams(window.location.search).get("highlight")}
                    />
                )}
                {activeTab === "tracking" && (
                    <DailyTracking
                        projectId={id}
                        highlightId={new URLSearchParams(window.location.search).get("highlight")}
                    />
                )}
                {activeTab === "blueprints" && (
                    <div className="card p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <Blueprints
                            projectId={id}
                            canUpload={isAdmin || isEngineer}
                            isAdmin={isAdmin}
                        />
                    </div>
                )}
                {activeTab === "receipts" && (
                    <Receipts
                        projectId={id}
                        highlightId={new URLSearchParams(window.location.search).get("highlight")}
                    />
                )}
                {activeTab === "collaboration" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
                        <ProjectChat projectId={id} />
                    </div>
                )}
            </div>

        </div>
    );
};

const InfoItem = ({ icon, label, value }) => (
    <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-foreground/5 flex items-center justify-center shrink-0 border border-border shadow-inner text-primary">
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1">{label}</p>
            <div className="text-base font-bold text-foreground">{value}</div>
        </div>
    </div>
);

// ─── Lifecycle Stepper ────────────────────────────────────────────────────────
const LIFECYCLE_STEPS = [
    { key: "legal_verification", tab: "legal", label: "Legal Verification", icon: <FaFileContract />, desc: "Land documents & ownership verification" },
    { key: "site_survey", tab: "survey", label: "Site Survey", icon: <FaRulerCombined />, desc: "Feasibility & site assessment" },
    { key: "design_permit", tab: "design", label: "Design & Permit", icon: <FaDraftingCompass />, desc: "Blueprint plans & Naksa Pass" },
    { key: "boq_estimation", tab: "boq", label: "BOQ / Estimation", icon: <FaCalculator />, desc: "Bill of quantities & costing" },
    { key: "construction", tab: "overview", label: "Construction", icon: <FaProjectDiagram />, desc: "Execution via Gantt timeline" },
    { key: "inspection", tab: "inspection", label: "Stage Inspections", icon: <FaClipboardCheck />, desc: "4-stage quality checkpoint" },
    { key: "completed", tab: "completion", label: "Completion", icon: <FaAward />, desc: "Nirman Sampanna & certificate" },
];

const LifecycleStepper = ({ project, onGoTo }) => {
    const currentPhase = project?.lifecyclePhase || "legal_verification";
    const phaseStatuses = project?.phaseStatuses || {};
    const currentIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === currentPhase);

    const getStepStatus = (step, idx) => {
        if (step.key === "completed" && currentPhase === "completed") return "done";
        const phaseStatus = phaseStatuses[step.key];
        if (phaseStatus === "approved") return "done";
        if (phaseStatus === "rejected") return "rejected";
        if (step.key === currentPhase) return "active";
        if (idx < currentIdx) return "done";
        return "locked";
    };

    const stepConfig = {
        done: { bar: "bg-emerald-400", dot: "bg-emerald-400 border-emerald-400", text: "text-emerald-400", chip: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", label: "Approved" },
        active: { bar: "bg-primary", dot: "bg-primary border-primary ring-4 ring-primary/20", text: "text-primary", chip: "text-primary bg-primary/10 border-primary/30 animate-pulse", label: "In Progress" },
        rejected: { bar: "bg-red-400", dot: "bg-red-400 border-red-400", text: "text-red-400", chip: "text-red-400 bg-red-400/10 border-red-400/30", label: "Rejected" },
        locked: { bar: "bg-foreground/10", dot: "border-border bg-foreground/5", text: "text-foreground-muted", chip: "text-foreground-muted bg-foreground/5 border-border", label: "Pending" },
    };

    const doneCount = LIFECYCLE_STEPS.filter((s, i) => getStepStatus(s, i) === "done").length;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="card p-6 border-border">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="font-black text-sm uppercase tracking-widest text-primary">Construction Lifecycle Progress</h3>
                    <span className="text-xs font-black text-foreground-muted">{doneCount} / {LIFECYCLE_STEPS.length} Phases Complete</span>
                </div>
                <div className="h-2 bg-foreground/10 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-700"
                        style={{ width: `${(doneCount / LIFECYCLE_STEPS.length) * 100}%` }}
                    />
                </div>
            </div>

            <div className="space-y-3">
                {LIFECYCLE_STEPS.map((step, idx) => {
                    const status = getStepStatus(step, idx);
                    const cfg = stepConfig[status];

                    return (
                        <div
                            key={step.key}
                            className={`card p-5 border rounded-2xl flex items-center gap-5 transition-all ${status === "active" ? "border-primary/40 bg-primary/5" :
                                    status === "done" ? "border-emerald-500/20 bg-emerald-500/5" :
                                        status === "rejected" ? "border-red-500/20 bg-red-500/5" :
                                            "border-border opacity-60"
                                }`}
                        >
                            {/* Step number / dot */}
                            <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 text-sm font-black ${cfg.dot} ${cfg.text}`}>
                                {status === "done" ? <FaCheckCircle size={16} /> : idx + 1}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`font-black text-sm ${cfg.text}`}>{step.label}</span>
                                    <span className={`inline-flex items-center text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${cfg.chip}`}>
                                        {cfg.label}
                                    </span>
                                </div>
                                <p className="text-xs text-foreground-muted mt-0.5">{step.desc}</p>
                            </div>

                            {/* Go to phase button */}
                            {status !== "locked" && (
                                <button
                                    onClick={() => onGoTo(step.tab)}
                                    className={`shrink-0 text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-xl border transition-all ${status === "active"
                                            ? "border-primary/40 text-primary hover:bg-primary/10"
                                            : status === "done"
                                                ? "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                                                : "border-border text-foreground-muted hover:bg-foreground/5"
                                        }`}
                                >
                                    {status === "active" ? "Continue →" : "View"}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ProjectDetail;

