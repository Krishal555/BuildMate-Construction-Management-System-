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
    FaHardHat, FaComments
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
        { id: "legal", label: "Legal Docs", icon: <FaFileContract /> },
        { id: "survey", label: "Site Survey", icon: <FaRulerCombined /> },
        { id: "design", label: "Design & Permit", icon: <FaDraftingCompass /> },
        { id: "boq", label: "BOQ / Costing", icon: <FaCalculator /> },
        { id: "inspection", label: "Inspections", icon: <FaClipboardCheck /> },
        { id: "completion", label: "Completion", icon: <FaAward /> },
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
            <header className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
                <div className="relative overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                    {/* Subtle gradient instead of heavy mesh */}
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/40 via-primary/20 to-transparent" />

                    <div className="relative p-6 sm:p-8">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                            <div className="flex-1 min-w-0">
                                {/* Status + meta row */}
                                <div className="flex flex-wrap items-center gap-3 mb-4">
                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium uppercase tracking-wide border ${getStatusColor(project.status)}`}>
                                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                                        {project.status || 'Active'}
                                    </span>
                                    {lastUpdated && (
                                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted">
                                            <FaClock size={10} className="opacity-50" /> Updated {lastUpdated}
                                        </span>
                                    )}
                                </div>

                                {/* Title */}
                                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-3">
                                    {project.title}
                                </h1>

                                {/* Description */}
                                <p className="text-sm text-foreground-muted leading-relaxed max-w-2xl">
                                    {project.description || 'Project management workspace for construction tracking and resource allocation.'}
                                </p>
                            </div>

                            {/* Actions */}
                            {isAdmin && (
                                <div className="shrink-0">
                                    <button
                                        onClick={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card hover:bg-foreground/5 hover:border-border text-foreground-muted hover:text-foreground transition-all duration-200 text-xs font-medium shadow-sm"
                                    >
                                        <FaEdit /> Edit Project
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Stats row */}
                        <div className="mt-8 pt-6 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-6">
                            {[
                                { icon: <FaMoneyBillWave />, label: 'Budget', value: `NPR ${project.budget?.toLocaleString() || '—'}`, color: 'text-foreground' },
                                { icon: <FaCalendarAlt />, label: 'Kickoff', value: project.startDate ? new Date(project.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD', color: 'text-foreground' },
                                { icon: <FaClock />, label: 'Deadline', value: project.endDate ? new Date(project.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD', color: 'text-foreground' },
                                { icon: <FaMapMarkerAlt />, label: 'Site', value: project.location || 'Central Hub', color: 'text-foreground' },
                            ].map((stat, i) => (
                                <div key={i} className="flex flex-col gap-1.5">
                                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted">
                                        <span className="opacity-50">{stat.icon}</span> {stat.label}
                                    </div>
                                    <div className={`text-sm font-semibold truncate ${stat.color}`}>{stat.value}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-[200ms] fill-mode-both border-b border-border">
                <div className="flex items-center gap-6 overflow-x-auto hide-scrollbar">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 py-3 text-sm font-medium whitespace-nowrap transition-all duration-200 border-b-2 ${isActive
                                    ? 'border-primary text-foreground'
                                    : 'border-transparent text-foreground-muted hover:text-foreground'
                                    }`}
                            >
                                <span className={`${isActive ? 'text-primary' : 'opacity-70'} transition-colors`}>
                                    {tab.icon}
                                </span>
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Tab Content */}
            <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-2 duration-300 min-h-[500px]">
                {activeTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-8">
                            {/* Unified Overview Card */}
                            <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                {/* Project Information */}
                                <div className="flex items-center gap-2.5 px-6 py-4 border-b border-border bg-foreground/[0.02]">
                                    <FaInfoCircle className="text-primary text-sm opacity-80" />
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Project Information</h2>
                                </div>
                                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <InfoItem icon={<FaCalendarAlt />} label="Kickoff Date" value={project.startDate ? new Date(project.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not Set'} />
                                    <InfoItem icon={<FaClock />} label="Deadline" value={project.endDate ? new Date(project.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not Set'} />
                                    <InfoItem icon={<FaMoneyBillWave />} label="Total Budget" value={`NPR ${project.budget?.toLocaleString() || '—'}`} accent="text-emerald-500" />
                                    <InfoItem icon={<FaMapMarkerAlt />} label="Project Site" value={project.location || 'Central Coordination Hub'} />
                                    <InfoItem icon={<FaProjectDiagram />} label="Created By" value={project.user?.name || 'Member Account'} />
                                    <InfoItem icon={<FaHardHat />} label="Project Type" value={project.type || 'Construction'} />
                                </div>

                                {/* Project Team subsection */}
                                <div className="border-t border-border">
                                    <div className="flex items-center gap-2.5 px-6 py-4 bg-foreground/[0.02]">
                                        <FaUsers className="text-primary text-sm opacity-80" />
                                        <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Project Team</h2>
                                    </div>
                                    <div className="px-6 pb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {project.clients && project.clients.length > 0 ? project.clients.map(client => {
                                            const invite = project.invitations?.find(i => i.role === 'client' && i.email === client.email);
                                            const isAccepted = invite?.status === 'Accepted';
                                            return <TeamMemberCard key={client._id} role="Client" icon={<FaUserTie />} name={client.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(client._id)} />;
                                        }) : <TeamMemberCard key="no-client" role="Client" icon={<FaUserTie />} name={null} status={null} onViewProfile={null} />}
                                        {(() => {
                                            const pm = project.projectManager;
                                            if (!pm) return <TeamMemberCard key="no-pm" role="Project Manager" icon={<FaUserCog />} name={null} status={null} onViewProfile={null} />;
                                            const invite = project.invitations?.find(i => i.role === 'project_manager' && i.email === pm.email);
                                            const isAccepted = invite?.status === 'Accepted' || pm._id === project.user?._id;
                                            return <TeamMemberCard key={pm._id} role="Project Manager" icon={<FaUserCog />} name={pm.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(pm._id)} />;
                                        })()}
                                        {project.engineers && project.engineers.length > 0 ? project.engineers.map(eng => {
                                            const invite = project.invitations?.find(i => i.role === 'engineer' && i.email === eng.email);
                                            const isAccepted = invite?.status === 'Accepted';
                                            return <TeamMemberCard key={eng._id || eng} role="Engineer" icon={<FaHardHat />} name={eng.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(eng._id || eng)} />;
                                        }) : <TeamMemberCard key="no-eng" role="Engineer" icon={<FaHardHat />} name={null} status={null} onViewProfile={null} />}
                                        {(() => {
                                            const contractors = project.assignedContractors || (project.assignedContractor ? [project.assignedContractor] : []);
                                            if (contractors.length === 0) return <TeamMemberCard key="no-contractor" role="Contractor" icon={<FaHardHat />} name={null} status={null} onViewProfile={null} />;
                                            return contractors.map((c, idx) => {
                                                const invite = project.invitations?.find(i => i.role === 'contractor' && i.email === c.email);
                                                const isAccepted = invite?.status === 'Accepted';
                                                return <TeamMemberCard key={c._id || idx} role="Contractor" icon={<FaHardHat />} name={c.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(c._id)} avatar={c.profilePicture} />;
                                            });
                                        })()}
                                    </div>
                                </div>

                                {/* Site Map subsection */}
                                {project.latitude && project.longitude && (
                                    <div className="border-t border-border">
                                        <div className="flex items-center gap-2.5 px-6 py-4 bg-foreground/[0.02]">
                                            <FaMapMarkerAlt className="text-primary text-sm opacity-80" />
                                            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Site Location</h2>
                                        </div>
                                        <div className="px-6 pb-6">
                                            <div className="h-[220px] w-full rounded-xl overflow-hidden border border-border relative group">
                                                <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/20 pointer-events-none transition-colors z-10 rounded-xl" />
                                                <MapContainer center={[project.latitude, project.longitude]} zoom={15} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                                                    <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" attribution='&copy; <a href="https://carto.com/">CartoDB</a>' />
                                                    <Marker position={[project.latitude, project.longitude]} />
                                                </MapContainer>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* Project Modules */}
                            <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="flex items-center gap-2.5 px-6 py-4 border-b border-border bg-foreground/[0.02]">
                                    <FaProjectDiagram className="text-primary text-sm opacity-80" />
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Project Modules</h2>
                                </div>
                                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {[
                                        { id: 'materials', icon: <FaBox />, title: 'Materials', desc: 'Track inventory, consumption & procurement across all site materials.', color: 'text-orange-500', bg: 'bg-orange-500/10', ring: 'group-hover:ring-orange-500/30' },
                                        { id: 'reports', icon: <FaFileAlt />, title: 'Reports', desc: 'Generate and export financial and progress reports for this project.', color: 'text-blue-500', bg: 'bg-blue-500/10', ring: 'group-hover:ring-blue-500/30' },
                                        { id: 'tracking', icon: <FaHistory />, title: 'Daily Tracking', desc: 'Log daily site activities, progress updates and team check-ins.', color: 'text-emerald-500', bg: 'bg-emerald-500/10', ring: 'group-hover:ring-emerald-500/30' },
                                        { id: 'blueprints', icon: <FaDraftingCompass />, title: 'Documents & Vault', desc: 'Upload and manage blueprints, permits and project files.', color: 'text-violet-500', bg: 'bg-violet-500/10', ring: 'group-hover:ring-violet-500/30' },
                                    ].map(mod => (
                                        <button
                                            key={mod.id}
                                            onClick={() => setActiveTab(mod.id)}
                                            className="group relative flex flex-col items-start text-left p-5 rounded-2xl bg-foreground/5 border border-border/50 hover:bg-card hover:border-transparent hover:shadow-xl transition-all duration-300 overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                            <div className={`w-12 h-12 rounded-xl ${mod.bg} ${mod.color} flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform duration-300 shadow-sm ring-1 ring-transparent ${mod.ring}`}>
                                                {mod.icon}
                                            </div>
                                            <h3 className="text-sm font-black text-foreground uppercase tracking-wider mb-2">{mod.title}</h3>
                                            <p className="text-xs text-foreground-muted leading-relaxed mb-6 flex-1">{mod.desc}</p>
                                            <div className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${mod.color} mt-auto`}>
                                                Open Module <span className="group-hover:translate-x-1 transition-transform">→</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </section>

                            {/* Advanced Tools */}
                            <section className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="flex items-center gap-2.5 px-6 py-4 border-b border-border bg-foreground/[0.02]">
                                    <FaProjectDiagram className="text-primary text-sm opacity-80" />
                                    <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Advanced Tools</h2>
                                </div>
                                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {[
                                        { label: 'Gantt Timeline', path: `/dashboard/projects/${id}/gantt`, desc: 'Visualize tasks, milestones and dependencies on a timeline.', icon: <FaProjectDiagram />, color: 'text-indigo-500', bg: 'bg-indigo-500/10', ring: 'group-hover:ring-indigo-500/30' },
                                        { label: 'BOQ Cost Estimator', path: `/dashboard/projects/${id}/cost`, desc: 'Build detailed bill-of-quantities and estimate project costs.', icon: <FaMoneyBillWave />, color: 'text-emerald-500', bg: 'bg-emerald-500/10', ring: 'group-hover:ring-emerald-500/30' },
                                        { label: 'Risk Matrix', path: `/dashboard/projects/${id}/risks`, desc: 'Identify, assess and mitigate project risks with a visual heatmap.', icon: <FaClipboardCheck />, color: 'text-amber-500', bg: 'bg-amber-500/10', ring: 'group-hover:ring-amber-500/30' },
                                        { label: 'Activity Heatmap', path: `/dashboard/projects/${id}/heatmap`, desc: 'Monitor team activity patterns and daily contribution pulse.', icon: <FaHistory />, color: 'text-orange-500', bg: 'bg-orange-500/10', ring: 'group-hover:ring-orange-500/30' },
                                    ].map(tool => (
                                        <button
                                            key={tool.label}
                                            onClick={() => navigate(tool.path)}
                                            className="group relative flex flex-col items-start text-left p-5 rounded-2xl bg-foreground/5 border border-border/50 hover:bg-card hover:border-transparent hover:shadow-xl transition-all duration-300 overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-br from-foreground/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                            <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform duration-300 shadow-sm ring-1 ring-transparent ${tool.ring}`}>
                                                {tool.icon}
                                            </div>
                                            <h3 className="text-sm font-black text-foreground uppercase tracking-wider mb-2">{tool.label}</h3>
                                            <p className="text-xs text-foreground-muted leading-relaxed mb-6 flex-1">{tool.desc}</p>
                                            <div className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${tool.color} mt-auto`}>
                                                Launch Tool <span className="group-hover:translate-x-1 transition-transform">→</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </section>

                        </div>

                        <div className="space-y-5">
                            <div className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border bg-foreground/[0.02]">
                                    <FaProjectDiagram className="text-primary text-sm opacity-80" />
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Quick Actions</h3>
                                </div>
                                <div className="p-4 space-y-2">
                                    <button
                                        onClick={() => setActiveTab('tracking')}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary font-black text-[10px] uppercase tracking-widest transition-all duration-200"
                                    >
                                        <FaHistory className="shrink-0" />
                                        {isClient ? 'View Site Monitoring' : 'Log Daily Progress'}
                                    </button>
                                    <button onClick={() => setActiveTab('materials')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border hover:bg-foreground/5 hover:border-primary/30 text-foreground-muted hover:text-foreground font-black text-[10px] uppercase tracking-widest transition-all duration-200">
                                        <FaBox className="shrink-0" />
                                        {isClient ? 'Monitor Resource Usage' : 'View Inventory'}
                                    </button>
                                    <button onClick={() => setActiveTab('reports')} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border hover:bg-foreground/5 hover:border-primary/30 text-foreground-muted hover:text-foreground font-black text-[10px] uppercase tracking-widest transition-all duration-200">
                                        <FaFileAlt className="shrink-0" /> Download Reports
                                    </button>
                                </div>
                            </div>




                            {/* Chat Widget */}
                            <div className="rounded-2xl border border-border bg-card overflow-hidden">
                                <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border bg-foreground/[0.02]">
                                    <FaComments className="text-primary text-sm opacity-80" />
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-muted">Team Chat</h3>
                                    <span className="ml-auto w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Live" />
                                </div>
                                <div className="p-4">
                                    <ProjectChat projectId={id} />
                                </div>
                            </div>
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
                {activeTab === "reports" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SubPageHeader title="Reports" onBack={() => setActiveTab("overview")} />
                        <Reports projectId={id} />
                    </div>
                )}
                {activeTab === "materials" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SubPageHeader title="Material Tracker" onBack={() => setActiveTab("overview")} />
                        <MaterialTracker
                            projectId={id}
                            highlightId={new URLSearchParams(window.location.search).get("highlight")}
                        />
                    </div>
                )}
                {activeTab === "tracking" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SubPageHeader title="Daily Tracking" onBack={() => setActiveTab("overview")} />
                        <DailyTracking
                            projectId={id}
                            highlightId={new URLSearchParams(window.location.search).get("highlight")}
                        />
                    </div>
                )}
                {activeTab === "blueprints" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SubPageHeader title="Documents & Vault" onBack={() => setActiveTab("overview")} />
                        <div className="card p-8">
                            <Blueprints
                                projectId={id}
                                canUpload={isAdmin || isEngineer}
                                isAdmin={isAdmin}
                            />
                        </div>
                    </div>
                )}
                {activeTab === "receipts" && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <SubPageHeader title="Receipts" onBack={() => setActiveTab("overview")} />
                        <Receipts
                            projectId={id}
                            highlightId={new URLSearchParams(window.location.search).get("highlight")}
                        />
                    </div>
                )}

            </div>

        </div>
    );
};

const InfoItem = ({ icon, label, value, accent }) => (
    <div className="flex flex-col gap-1.5 p-4 rounded-xl border border-border/50 bg-foreground/5 hover:bg-card hover:border-border transition-colors duration-200 shadow-sm">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground-muted">
            <span className="opacity-50 text-primary">{icon}</span> {label}
        </div>
        <div className={`text-sm font-semibold truncate ${accent || 'text-foreground'}`}>{value}</div>
    </div>
);

const SubPageHeader = ({ title, onBack }) => (
    <div className="flex items-center gap-5 mb-8 p-3 rounded-2xl border border-border bg-card shadow-sm">
        <button
            onClick={onBack}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-foreground/5 hover:bg-primary/10 hover:text-primary transition-all duration-200 group"
            title="Back to Overview"
        >
            <span className="text-foreground-muted group-hover:text-primary transition-colors text-lg">←</span>
        </button>
        <h2 className="text-sm font-black uppercase tracking-widest text-foreground flex-1">{title}</h2>
        <div className="hidden sm:block px-4 py-1.5 rounded-lg bg-foreground/5 text-[9px] font-black text-foreground-muted uppercase tracking-widest border border-border/50">
            Active Module
        </div>
    </div>
);

const TeamMemberCard = ({ role, icon, name, status, onViewProfile, avatar }) => {
    const initials = name ? name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() : '?';
    return (
        <div className="group flex flex-col gap-3 p-4 rounded-xl border border-border/50 bg-foreground/5 hover:bg-card hover:border-border transition-all duration-300 shadow-sm">
            <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary font-semibold text-sm overflow-hidden group-hover:ring-2 group-hover:ring-primary/20 transition-all duration-300">
                        {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : <span>{initials}</span>}
                    </div>
                    {status === 'confirmed' && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" title="Confirmed" />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-primary/70 mb-0.5 flex items-center gap-1.5"><span className="opacity-70">{icon}</span> {role}</p>
                    <p className={`text-sm font-semibold truncate leading-tight ${name ? 'text-foreground' : 'text-foreground-muted/40 italic'}`}>
                        {name || 'Not Assigned'}
                    </p>
                </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide px-2.5 py-0.5 rounded-md border ${!status ? 'text-foreground-muted/50 bg-foreground/5 border-border/50' :
                    status === 'confirmed' ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' :
                        'text-amber-500 bg-amber-500/10 border-amber-500/20'
                    }`}>
                    {!status ? 'Unassigned' : status === 'confirmed' ? <><FaCheckCircle size={10} /> Confirmed</> : <><FaHourglassHalf size={10} /> Pending</>}
                </span>
                {onViewProfile && name && (
                    <button
                        onClick={onViewProfile}
                        className="text-[10px] font-semibold uppercase tracking-wider text-foreground-muted hover:text-primary transition-colors duration-200 flex items-center gap-1"
                    >
                        Profile <span className="text-xs">→</span>
                    </button>
                )}
            </div>
        </div>
    );
};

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
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                        <FaProjectDiagram className="text-primary opacity-80" /> Lifecycle Progress
                    </h3>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-primary bg-primary/10 px-2.5 py-1 rounded-md">{doneCount} / {LIFECYCLE_STEPS.length} Complete</span>
                </div>
                <div className="h-1.5 bg-foreground/5 rounded-full overflow-hidden border border-border/50">
                    <div
                        className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-700 relative overflow-hidden"
                        style={{ width: `${(doneCount / LIFECYCLE_STEPS.length) * 100}%` }}
                    >
                        <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] -skew-x-12" />
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                {LIFECYCLE_STEPS.map((step, idx) => {
                    const status = getStepStatus(step, idx);
                    const cfg = stepConfig[status];

                    return (
                        <div
                            key={step.key}
                            className={`p-5 border rounded-2xl flex items-center gap-5 transition-all duration-300 ${status === "active" ? "border-primary/30 bg-primary/5 shadow-md shadow-primary/5" :
                                status === "done" ? "border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/40" :
                                    status === "rejected" ? "border-red-500/20 bg-red-500/5" :
                                        "border-border/50 bg-card opacity-70"
                                }`}
                        >
                            {/* Step number / dot */}
                            <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 text-sm font-bold ${cfg.dot} ${cfg.text}`}>
                                {status === "done" ? <FaCheckCircle size={16} /> : idx + 1}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <span className={`font-semibold text-sm ${cfg.text}`}>{step.label}</span>
                                    <span className={`inline-flex items-center text-[10px] font-medium uppercase tracking-wide px-2 py-0.5 rounded-md border ${cfg.chip}`}>
                                        {cfg.label}
                                    </span>
                                </div>
                                <p className="text-xs text-foreground-muted mt-0.5">{step.desc}</p>
                            </div>

                            {/* Go to phase button */}
                            {status !== "locked" && (
                                <button
                                    onClick={() => onGoTo(step.tab)}
                                    className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider px-4 py-2 rounded-xl border transition-all shadow-sm ${status === "active"
                                        ? "border-primary/30 text-primary hover:bg-primary/10"
                                        : status === "done"
                                            ? "border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/10"
                                            : "border-border text-foreground-muted hover:bg-foreground/5 hover:text-foreground"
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

