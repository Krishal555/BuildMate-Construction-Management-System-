import React, { useEffect, useState, useContext, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjects, getProjectById } from "../../services/dashboardService.js";
import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import Reports from "../Reports/Reports.jsx";
import Materials from "../Materials/Materials.jsx";
import DailyTracking from "./DailyTracking.jsx";
import Receipts from "../PurchaseRequests/Receipts.jsx";
import ProjectForm from "./ProjectForm.jsx";
import Blueprints from "./Blueprints.jsx";
import {
    FaProjectDiagram, FaFileAlt, FaBox, FaHistory, FaReceipt, FaInfoCircle,
    FaCalendarAlt, FaMoneyBillWave, FaMapMarkerAlt, FaUserTie, FaUserCog,
    FaUsers, FaEdit, FaDraftingCompass
} from "react-icons/fa";

const ProjectDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("overview");
    const [isEditing, setIsEditing] = useState(false);

    const fetchProject = useCallback(async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const data = await getProjectById(token, id);

            if (data) {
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

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    if (loading) return <Loading message="Opening Project Workspace..." />;
    if (error) return <div className="p-8"><ErrorNotification message={error} onClose={() => navigate("/dashboard/projects")} /></div>;
    if (!project) return null;

    const tabs = [
        { id: "overview", label: "Overview", icon: <FaInfoCircle /> },
        { id: "blueprints", label: "Blueprints", icon: <FaDraftingCompass /> },
        { id: "reports", label: "Reports", icon: <FaFileAlt /> },
        { id: "materials", label: "Materials", icon: <FaBox /> },
        { id: "tracking", label: "Daily Tracking", icon: <FaHistory /> },
        { id: "receipts", label: "Receipts", icon: <FaReceipt /> },
    ];

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "active":
            case "in progress": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
            case "completed": return "text-blue-500 bg-blue-500/10 border-blue-500/20";
            case "planned": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
            default: return "text-foreground-muted bg-white/5 border-white/10";
        }
    };

    const isOwner = project.user?._id === user?._id || project.user === user?._id;
    const isPM = project.projectManager?._id === user?._id || project.projectManager === user?._id;
    const isClient = project.client?._id === user?._id || project.client === user?._id;
    const isEngineer = project.engineers?.some(e => (e?._id || e) === user?._id);
    const isAdmin = user?.role === 'admin' || isOwner || isPM;

    return (
        <div className="animate-fade-in max-w-7xl mx-auto py-4 px-4 sm:px-6">


            {/* Project Header Card */}
            <header className="mb-10">
                <div className="card p-0 overflow-hidden border-white/5 bg-neutral-950/40 shadow-2xl">
                    <div className="bg-gradient-to-r from-primary/20 via-primary/5 to-transparent p-8 md:p-10 border-b border-white/5 relative">
                        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                            <FaProjectDiagram size={120} />
                        </div>

                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
                            <div>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border mb-4 ${getStatusColor(project.status)}`}>
                                    <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></div>
                                    {project.status || "Active"}
                                </div>
                                <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-white mb-4 leading-tight">
                                    {project.title}
                                </h1>
                                <p className="text-foreground-muted text-lg max-w-3xl leading-relaxed italic border-l-2 border-primary/20 pl-6">
                                    "{project.description || "Project management workspace for construction tracking and resource allocation."}"
                                </p>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-4">
                                {isAdmin && (
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="btn btn-secondary flex items-center gap-2 px-6 py-4 text-[10px] font-black uppercase tracking-widest border-white/10 hover:border-primary/50"
                                    >
                                        <FaEdit /> Edit Project
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-white/5 bg-white/[0.02]">
                        <div className="p-6 md:p-8 text-center">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2">Budget Allocation</p>
                            <p className="text-xl md:text-2xl font-black text-emerald-500 font-mono">NPR {project.budget?.toLocaleString()}</p>
                        </div>
                        <div className="p-6 md:p-8 text-center">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2">Start Date</p>
                            <p className="text-xl md:text-2xl font-black text-white">{project.startDate ? new Date(project.startDate).toLocaleDateString() : 'TBD'}</p>
                        </div>
                        <div className="p-6 md:p-8 text-center">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2">End Date</p>
                            <p className="text-xl md:text-2xl font-black text-white">{project.endDate ? new Date(project.endDate).toLocaleDateString() : 'TBD'}</p>
                        </div>
                        <div className="p-6 md:p-8 text-center">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.25em] mb-2">Location</p>
                            <p className="text-xl md:text-2xl font-black text-primary truncate px-2">{project.location || "Sector Assigned"}</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="flex overflow-x-auto gap-2 mb-8 pb-2 no-scrollbar">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all whitespace-nowrap border ${activeTab === tab.id
                            ? "bg-primary text-white border-primary shadow-xl shadow-primary/20 scale-105"
                            : "bg-white/5 text-foreground-muted border-white/5 hover:bg-white/10 hover:text-white"
                            }`}
                    >
                        {tab.icon} {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="animate-fade-in min-h-[500px]">
                {activeTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-8">
                            <section className="card p-8 bg-neutral-950/20 border-white/5">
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

                            <section className="card p-8 bg-neutral-950/20 border-white/5">
                                <h2 className="text-xl font-black mb-6 flex items-center gap-3 uppercase tracking-wider">
                                    <FaUsers className="text-primary" /> Project Team
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                                    <InfoItem icon={<FaUserTie />} label="Project Client" value={project.client?.name || "Not Assigned"} />
                                    <InfoItem icon={<FaUserCog />} label="Project Manager" value={project.projectManager?.name || "Not Assigned"} />
                                    <InfoItem
                                        icon={<FaUsers />}
                                        label="Engineers"
                                        value={
                                            project.engineers && project.engineers.length > 0
                                                ? <div className="flex flex-wrap gap-2 mt-1">
                                                    {project.engineers.map(eng => (
                                                        <span key={eng._id} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold uppercase tracking-tight">
                                                            {eng.name}
                                                        </span>
                                                    ))}
                                                </div>
                                                : "No Engineers Assigned"
                                        }
                                    />
                                </div>
                            </section>

                            <section className="card p-8 bg-neutral-950/20 border-white/5">
                                <h2 className="text-xl font-black mb-6 uppercase tracking-wider">Scope & Instructions</h2>
                                <p className="text-gray-400 leading-relaxed">
                                    {project.description || "No specific scope of work has been detailed for this project yet. Please coordinate with the project manager for task-specific instructions."}
                                </p>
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
                                    <button onClick={() => setActiveTab('reports')} className="w-full border border-white/10 hover:bg-white/5 py-4 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all">Download Reports</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === "reports" && <Reports projectId={id} />}
                {activeTab === "blueprints" && <Blueprints projectId={id} isEngineer={isEngineer} isAdmin={isAdmin} />}
                {activeTab === "materials" && <Materials projectId={id} />}
                {activeTab === "tracking" && <DailyTracking projectId={id} />}
                {activeTab === "receipts" && <Receipts projectId={id} />}
            </div>

            {/* Edit Modal */}
            {isEditing && (
                <ProjectForm
                    initialData={project}
                    onClose={() => setIsEditing(false)}
                    onSuccess={() => {
                        setIsEditing(false);
                        fetchProject();
                    }}
                />
            )}
        </div>
    );
};

const InfoItem = ({ icon, label, value }) => (
    <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0 border border-white/5 shadow-inner text-primary">
            {icon}
        </div>
        <div>
            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-[0.2em] mb-1">{label}</p>
            <div className="text-base font-bold text-gray-200">{value}</div>
        </div>
    </div>
);

export default ProjectDetail;
