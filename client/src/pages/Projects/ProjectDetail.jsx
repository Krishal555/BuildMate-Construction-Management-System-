import React, { useEffect, useState, useContext, useCallback } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { getProjectById } from "../../services/dashboardService";
import Loading from "../../components/ui/loading/loading.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Card from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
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
import {
  FileText,
  Package,
  History as LucideHistory,
  Receipt as LucideReceipt,
  Info,
  Calendar,
  DollarSign,
  MapPin,
  User,
  Settings,
  Users,
  Edit2,
  Compass,
  Clock,
  CheckCircle2,
  Hourglass,
  FileSignature,
  Ruler,
  Calculator,
  ClipboardCheck,
  Award,
  Layers,
  MessageSquare,
  ChevronRight,
  ShieldAlert,
  ArrowLeft,
  ChevronLeft,
  Share2,
  Lock,
  Workflow,
  Sparkles,
  ArrowRight
} from "lucide-react";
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

  const isOverview = activeTab === "overview";

  return (
    <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both" style={{ fontFamily: "'Inter', sans-serif" }}>

      {/* Project Header Card */}
      <header className="mb-6 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {/* Subtle gradient accent bar */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/60 via-primary/30 to-transparent" />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex-1 min-w-0">
                {/* Status + Meta Row */}
                <div className="flex flex-wrap items-center gap-3 mb-3.5">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest border ${getStatusColor(project.status)}`}>
                    <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
                    {project.status || 'Active'}
                  </span>
                  {lastUpdated && (
                    <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-foreground-muted">
                      <Clock size={11} className="opacity-55" /> Updated {lastUpdated}
                    </span>
                  )}
                </div>

                <PageHeader
                  eyebrow="Project Workspace"
                  title={project.title}
                  description={project.description || 'Project management workspace for construction tracking and resource allocation.'}
                  className="p-0 border-0 shadow-none bg-transparent"
                />
              </div>

              {/* Actions Header trigger */}
              {isAdmin && (
                <div className="shrink-0 flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground/5 border border-border hover:bg-primary/10 hover:border-primary/20 hover:text-primary text-xs font-black uppercase tracking-widest transition-all duration-200 cursor-pointer active:scale-95 shadow-sm"
                  >
                    <Edit2 size={12} /> Edit Workspace
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      alert("Workspace link copied to clipboard!");
                    }}
                    className="flex items-center justify-center w-9 h-9 rounded-xl bg-foreground/5 border border-border hover:bg-foreground/10 text-foreground-muted hover:text-foreground transition-all duration-200 cursor-pointer active:scale-95 shadow-sm"
                    title="Share Workspace Link"
                  >
                    <Share2 size={13} />
                  </button>
                </div>
              )}
            </div>

            {/* Quick Stats Grid Row */}
            <div className="mt-8 pt-6 border-t border-border/60 grid grid-cols-2 sm:grid-cols-4 gap-6 select-none bg-foreground/[0.005] rounded-xl px-4 py-4">
              {[
                { icon: <DollarSign size={13} />, label: 'Financial Budget', value: `NPR ${project.budget?.toLocaleString() || '—'}`, color: 'text-foreground' },
                { icon: <Calendar size={13} />, label: 'Kickoff Date', value: project.startDate ? new Date(project.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD', color: 'text-foreground' },
                { icon: <Clock size={13} />, label: 'Milestone Deadline', value: project.endDate ? new Date(project.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD', color: 'text-foreground' },
                { icon: <MapPin size={13} />, label: 'Development Site', value: project.location || 'Central Site', color: 'text-foreground' },
              ].map((stat, i) => (
                <div key={i} className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-foreground-muted">
                    <span className="text-primary shrink-0">{stat.icon}</span> <span>{stat.label}</span>
                  </div>
                  <div className={`text-xs font-black truncate mt-1 ${stat.color}`}>{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Sticky Notion-style Horizontal Tabs */}
      <div className="sticky top-[56px] z-30 mb-6 bg-background/80 backdrop-blur-md border-b border-border/60 py-1.5 select-none -mx-4 px-4 sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-5 overflow-x-auto hide-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  const searchParams = new URLSearchParams(window.location.search);
                  searchParams.set("tab", tab.id);
                  navigate({ search: searchParams.toString() }, { replace: true });
                }}
                className={`flex items-center gap-2 py-2 px-1 text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all duration-200 border-b-2 cursor-pointer focus:outline-none ${isActive
                  ? 'border-primary text-primary font-black translate-y-[1.5px]'
                  : 'border-transparent text-foreground-muted hover:text-foreground hover:border-border/80'
                  }`}
              >
                <span className="shrink-0">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Multi-Column Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Workspace Canvas (Left Wing) */}
        <div className={isOverview ? "lg:col-span-8 space-y-10" : "lg:col-span-12"}>
          <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-2 duration-300 min-h-[500px]">

            {activeTab === "overview" && (
              <div className="space-y-10">

                {/* Airbnb/Stripe Workflow pipeline Stepper */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-border/60">
                    <h3 className="text-xs font-black uppercase tracking-widest text-foreground flex items-center gap-2">
                      <Workflow size={13} className="text-primary" /> Project Lifecycle Progress
                    </h3>
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">
                      Active: {project.lifecyclePhase ? project.lifecyclePhase.replace('_', ' ') : 'legal verification'}
                    </span>
                  </div>

                  {/* Stepper Pipeline track wrapper */}
                  <div className="relative flex flex-col md:flex-row justify-between items-center gap-4 py-4 select-none overflow-x-auto hide-scrollbar">
                    {[
                      { key: "legal_verification", label: "Legal", icon: <FileSignature size={12} /> },
                      { key: "site_survey", label: "Survey", icon: <Ruler size={12} /> },
                      { key: "design_permit", label: "Design", icon: <Compass size={12} /> },
                      { key: "boq_estimation", label: "BOQ", icon: <Calculator size={12} /> },
                      { key: "inspection", label: "Inspection", icon: <ClipboardCheck size={12} /> },
                      { key: "completed", label: "Completion", icon: <Award size={12} /> },
                    ].map((step, idx) => {
                      const currentPhase = project.lifecyclePhase || "legal_verification";
                      const phaseStatuses = project.phaseStatuses || {};
                      const currentStepIdx = ["legal_verification", "site_survey", "design_permit", "boq_estimation", "inspection", "completed"].indexOf(currentPhase);

                      const isDone = phaseStatuses[step.key] === "approved" || idx < currentStepIdx;
                      const isActive = step.key === currentPhase;

                      return (
                        <div
                          key={step.key}
                          onClick={() => {
                            const tabMap = {
                              legal_verification: "legal",
                              site_survey: "survey",
                              design_permit: "design",
                              boq_estimation: "boq",
                              inspection: "inspection",
                              completed: "completion"
                            };
                            setActiveTab(tabMap[step.key]);
                          }}
                          className="group flex flex-col items-center flex-1 min-w-[90px] relative cursor-pointer"
                        >
                          {/* Horizontal rail line connection */}
                          {idx < 5 && (
                            <div className={`absolute top-4 left-[50%] right-[-50%] h-[2px] z-0 transition-all duration-300 ${isDone ? 'bg-emerald-500/50' : 'bg-border/60'
                              }`} />
                          )}

                          {/* Node visual */}
                          <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 z-10 transition-all duration-300 shadow-sm ${isDone
                            ? "bg-emerald-500/10 border-emerald-500 text-emerald-500 group-hover:bg-emerald-500/20"
                            : isActive
                              ? "bg-primary/15 border-primary text-primary ring-4 ring-primary/20"
                              : "bg-card border-border text-foreground-muted group-hover:border-foreground-muted/80 group-hover:bg-foreground/[0.02]"
                            }`}>
                            {isDone ? <CheckCircle2 size={13} /> : idx + 1}
                          </div>

                          <span className={`text-[9px] font-black uppercase tracking-widest mt-2.5 transition-colors ${isActive ? "text-primary font-black" : "text-foreground-muted group-hover:text-foreground"
                            }`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Geospatial Site Location Map */}
                {project.latitude && project.longitude && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                      <MapPin size={13} className="text-primary" />
                      <h2 className="text-xs font-black uppercase tracking-widest text-foreground">Geospatial Site Location</h2>
                    </div>
                    <div className="h-[240px] w-full rounded-2xl overflow-hidden border border-border relative group shadow-sm">
                      <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/20 pointer-events-none transition-colors z-10 rounded-2xl" />
                      <MapContainer center={[project.latitude, project.longitude]} zoom={15} style={{ height: '100%', width: '100%', zIndex: 1 }}>
                        <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" attribution='&copy; <a href="https://carto.com/">CartoDB</a>' />
                        <Marker position={[project.latitude, project.longitude]} />
                      </MapContainer>
                    </div>
                  </div>
                )}

                {/* Operational Modules block */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                    <Layers size={13} className="text-primary" />
                    <h2 className="text-xs font-black uppercase tracking-widest text-foreground">Operational Modules</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { id: 'materials', icon: <Package size={14} />, title: 'Materials', desc: 'Track inventory, consumption & procurement across all site materials.', color: 'text-orange-500', bg: 'bg-orange-500/10', ring: 'group-hover:border-orange-500/30' },
                      { id: 'reports', icon: <FileText size={14} />, title: 'Reports & Audits', desc: 'Generate and export financial and progress reports for this project.', color: 'text-blue-500', bg: 'bg-blue-500/10', ring: 'group-hover:border-blue-500/30' },
                      { id: 'tracking', icon: <LucideHistory size={14} />, title: 'Daily Tracking', desc: 'Log daily site activities, progress updates and team check-ins.', color: 'text-emerald-500', bg: 'bg-emerald-500/10', ring: 'group-hover:border-emerald-500/30' },
                      { id: 'blueprints', icon: <Compass size={14} />, title: 'Documents & Vault', desc: 'Upload and manage blueprints, permits and project files.', color: 'text-violet-500', bg: 'bg-violet-500/10', ring: 'group-hover:border-violet-500/30' },
                    ].map(mod => (
                      <button
                        key={mod.id}
                        onClick={() => {
                          setActiveTab(mod.id);
                          const searchParams = new URLSearchParams(window.location.search);
                          searchParams.set("tab", mod.id);
                          navigate({ search: searchParams.toString() }, { replace: true });
                        }}
                        className="group relative flex flex-col items-start text-left p-5 rounded-2xl bg-card border border-border hover:border-primary/20 hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer"
                      >
                        <div className={`w-10 h-10 rounded-xl ${mod.bg} ${mod.color} flex items-center justify-center text-xl mb-4 group-hover:scale-105 transition-transform duration-300 shadow-sm`}>
                          {mod.icon}
                        </div>
                        <h3 className="text-xs font-black text-foreground uppercase tracking-wider mb-1.5">{mod.title}</h3>
                        <p className="text-xs text-foreground-muted leading-relaxed mb-4 flex-1">{mod.desc}</p>
                        <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest ${mod.color} mt-auto`}>
                          Open Module <ArrowRight size={10} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced Engineering Tools */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                    <Sparkles size={13} className="text-primary" />
                    <h2 className="text-xs font-black uppercase tracking-widest text-foreground">Advanced Engineering Tools</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Gantt Timeline', path: `/dashboard/projects/${id}/gantt`, desc: 'Visualize tasks, milestones and dependencies on a timeline.', icon: <Layers size={14} />, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                      { label: 'BOQ Cost Estimator', path: `/dashboard/projects/${id}/cost`, desc: 'Build detailed bill-of-quantities and estimate project costs.', icon: <DollarSign size={14} />, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                      { label: 'Risk Matrix', path: `/dashboard/projects/${id}/risks`, desc: 'Identify, assess and mitigate project risks with a visual heatmap.', icon: <ClipboardCheck size={14} />, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                      { label: 'Activity Heatmap', path: `/dashboard/projects/${id}/heatmap`, desc: 'Monitor team activity patterns and daily contribution pulse.', icon: <LucideHistory size={14} />, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                    ].map(tool => (
                      <button
                        key={tool.label}
                        onClick={() => navigate(tool.path)}
                        className="group relative flex flex-col items-start text-left p-5 rounded-2xl bg-card border border-border hover:border-primary/20 hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer"
                      >
                        <div className={`w-10 h-10 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center text-xl mb-4 group-hover:scale-105 transition-transform duration-300 shadow-sm`}>
                          {tool.icon}
                        </div>
                        <h3 className="text-xs font-black text-foreground uppercase tracking-wider mb-1.5">{tool.label}</h3>
                        <p className="text-xs text-foreground-muted leading-relaxed mb-4 flex-1">{tool.desc}</p>
                        <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest ${tool.color} mt-auto`}>
                          Launch Tool <ArrowRight size={10} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Timeline activity log block */}
                <div className="space-y-4 pt-4 border-t border-border/60">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                    <LucideHistory size={13} className="text-primary" />
                    <h2 className="text-xs font-black uppercase tracking-widest text-foreground">Recent Activity & Handoff Audit Logs</h2>
                  </div>
                  <div className="relative border-l border-border/60 pl-6 ml-3 space-y-6 select-none">
                    {[
                      {
                        title: "Legal Ownership Checkpoint",
                        phaseKey: "legal_verification",
                        successDesc: "Property documents and Lalpurja certificates verified and signed off.",
                        pendingDesc: "Ownership certificate validation in progress.",
                        date: project.startDate ? new Date(project.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "Initial"
                      },
                      {
                        title: "Geotechnical Survey Milestone",
                        phaseKey: "site_survey",
                        successDesc: "Soil properties, gradient profiles, and site utility availability confirmed.",
                        pendingDesc: "On-site topographical survey pending approval.",
                        date: project.startDate ? new Date(new Date(project.startDate).getTime() + 86400000 * 2).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "Day 2"
                      },
                      {
                        title: "Blueprint Engineering Approval",
                        phaseKey: "design_permit",
                        successDesc: "Architectural drawings uploaded and local municipal permits recorded.",
                        pendingDesc: "Building schematic validations pending submission.",
                        date: project.startDate ? new Date(new Date(project.startDate).getTime() + 86400000 * 5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "Day 5"
                      },
                      {
                        title: "Quantities Baseline Estimation",
                        phaseKey: "boq_estimation",
                        successDesc: "Cost ledgers, materials calculations, and baseline quantities calculated.",
                        pendingDesc: "Budget sheet estimation in progress.",
                        date: project.startDate ? new Date(new Date(project.startDate).getTime() + 86400000 * 7).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : "Day 7"
                      }
                    ].map((act, idx) => {
                      const isDone = project.phaseStatuses?.[act.phaseKey] === "approved";
                      return (
                        <div key={idx} className="relative">
                          {/* Connector node bullet */}
                          <span className={`absolute -left-[31px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-card ${isDone ? "border-emerald-500 bg-emerald-500 animate-pulse" : "border-border bg-card"
                            }`} />
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-black uppercase tracking-wider text-foreground">{act.title}</h4>
                              <span className="text-[9px] text-foreground-muted font-bold ml-auto">{act.date}</span>
                            </div>
                            <p className="text-xs text-foreground-muted mt-1 leading-relaxed">
                              {isDone ? act.successDesc : act.pendingDesc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* ── Lifecycle Modules ──────────────────────────── */}
            {activeTab === "lifecycle" && (
              <LifecycleStepper project={project} onGoTo={setActiveTab} />
            )}
            {activeTab === "legal" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <LegalDocVerification projectId={id} isAdmin={isAdmin} project={project} />
              </section>
            )}
            {activeTab === "survey" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <SiteSurveyModule projectId={id} isAdmin={isAdmin} project={project} />
              </section>
            )}
            {activeTab === "design" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <DesignPermitModule projectId={id} isAdmin={isAdmin} project={project} />
              </section>
            )}
            {activeTab === "boq" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <BOQEstimator projectId={id} isAdmin={isAdmin} project={project} />
              </section>
            )}
            {activeTab === "inspection" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <StageInspection projectId={id} isAdmin={isAdmin} project={project} />
              </section>
            )}
            {activeTab === "completion" && (
              <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <ProjectCompletion projectId={id} isAdmin={isAdmin} project={project} />
              </section>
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
                <Blueprints
                  projectId={id}
                  canUpload={isAdmin || isEngineer}
                  isAdmin={isAdmin}
                />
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

        {/* Right Utility Sidepanel Zone (Rendered dynamically only on Overview) */}
        {isOverview && (
          <div className="lg:col-span-4 space-y-8 lg:border-l lg:border-border/60 lg:pl-8 animate-in fade-in slide-in-from-right-4 duration-500">

            {/* Quick Action Controls widget stack */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                <Sparkles size={13} className="text-primary" />
                <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Quick Actions</h3>
              </div>
              <div className="space-y-2 select-none">
                <button
                  onClick={() => {
                    setActiveTab('tracking');
                    const searchParams = new URLSearchParams(window.location.search);
                    searchParams.set("tab", "tracking");
                    navigate({ search: searchParams.toString() }, { replace: true });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary font-black text-[10px] uppercase tracking-widest transition-all duration-200 cursor-pointer active:scale-95 text-left"
                >
                  <LucideHistory size={12} className="shrink-0" />
                  <span>{isClient ? 'View Site Monitoring' : 'Log Daily Progress'}</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('materials');
                    const searchParams = new URLSearchParams(window.location.search);
                    searchParams.set("tab", "materials");
                    navigate({ search: searchParams.toString() }, { replace: true });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border hover:bg-foreground/5 hover:border-primary/30 text-foreground-muted hover:text-foreground font-black text-[10px] uppercase tracking-widest transition-all duration-200 cursor-pointer active:scale-95 text-left"
                >
                  <Package size={12} className="shrink-0" />
                  <span>{isClient ? 'Monitor Resource Usage' : 'View Inventory'}</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('reports');
                    const searchParams = new URLSearchParams(window.location.search);
                    searchParams.set("tab", "reports");
                    navigate({ search: searchParams.toString() }, { replace: true });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border hover:bg-foreground/5 hover:border-primary/30 text-foreground-muted hover:text-foreground font-black text-[10px] uppercase tracking-widest transition-all duration-200 cursor-pointer active:scale-95 text-left"
                >
                  <FileText size={12} className="shrink-0" />
                  <span>Download Reports</span>
                </button>
              </div>
            </div>

            {/* Team Registry lists */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                <Users size={13} className="text-primary" />
                <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Project Team Registry</h3>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {project.clients && project.clients.length > 0 ? project.clients.map(client => {
                  const invite = project.invitations?.find(i => i.role === 'client' && i.email === client.email);
                  const isAccepted = invite?.status === 'Accepted';
                  return <TeamMemberCard key={client._id} role="Client" icon={<User size={10} />} name={client.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(client._id)} />;
                }) : <TeamMemberCard key="no-client" role="Client" icon={<User size={10} />} name={null} status={null} onViewProfile={null} />}
                {(() => {
                  const pm = project.projectManager;
                  if (!pm) return <TeamMemberCard key="no-pm" role="Project Manager" icon={<Settings size={10} />} name={null} status={null} onViewProfile={null} />;
                  const invite = project.invitations?.find(i => i.role === 'project_manager' && i.email === pm.email);
                  const isAccepted = invite?.status === 'Accepted' || pm._id === project.user?._id;
                  return <TeamMemberCard key={pm._id} role="Project Manager" icon={<Settings size={10} />} name={pm.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(pm._id)} />;
                })()}
                {project.engineers && project.engineers.length > 0 ? project.engineers.map(eng => {
                  const invite = project.invitations?.find(i => i.role === 'engineer' && i.email === eng.email);
                  const isAccepted = invite?.status === 'Accepted';
                  return <TeamMemberCard key={eng._id || eng} role="Engineer" icon={<WrenchIcon size={10} />} name={eng.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(eng._id || eng)} />;
                }) : <TeamMemberCard key="no-eng" role="Engineer" icon={<WrenchIcon size={10} />} name={null} status={null} onViewProfile={null} />}
                {(() => {
                  const contractors = project.assignedContractors || (project.assignedContractor ? [project.assignedContractor] : []);
                  if (contractors.length === 0) return <TeamMemberCard key="no-contractor" role="Contractor" icon={<WrenchIcon size={10} />} name={null} status={null} onViewProfile={null} />;
                  return contractors.map((c, idx) => {
                    const invite = project.invitations?.find(i => i.role === 'contractor' && i.email === c.email);
                    const isAccepted = invite?.status === 'Accepted';
                    return <TeamMemberCard key={c._id || idx} role="Contractor" icon={<WrenchIcon size={10} />} name={c.name} status={isAccepted ? 'confirmed' : 'pending'} onViewProfile={() => viewProfile(c._id)} avatar={c.profilePicture} />;
                  });
                })()}
              </div>
            </div>

            {/* Team Communication live Chat */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/60">
                <MessageSquare size={13} className="text-primary" />
                <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Project Communication</h3>
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" title="Live Connection" />
              </div>
              <ProjectChat projectId={id} />
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

/* upgraded modular subcomponents */

const InfoItem = ({ icon, label, value, accent }) => (
  <div className="flex flex-col gap-1.5 p-4 rounded-xl border border-border bg-card hover:bg-foreground/[0.005] hover:border-primary/20 transition-all duration-200 shadow-sm">
    <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-foreground-muted">
      <span className="opacity-75 text-primary shrink-0">{icon}</span> <span>{label}</span>
    </div>
    <div className={`text-xs font-black truncate mt-1 ${accent || 'text-foreground'}`}>{value}</div>
  </div>
);

const SubPageHeader = ({ title, onBack }) => (
  <div className="flex items-center gap-4 mb-6 p-4 rounded-2xl border border-border bg-card shadow-sm select-none">
    <button
      onClick={onBack}
      className="flex items-center justify-center w-8 h-8 rounded-xl bg-foreground/5 hover:bg-primary/10 hover:text-primary transition-all duration-200 cursor-pointer active:scale-95 group"
      title="Back to Overview"
    >
      <ChevronLeft size={16} className="text-foreground-muted group-hover:text-primary" />
    </button>
    <h2 className="text-xs font-black uppercase tracking-widest text-foreground flex-1">{title}</h2>
    <span className="px-3 py-1 rounded-md bg-foreground/5 border border-border/50 text-[9px] font-black tracking-widest text-foreground-muted uppercase">Active Module</span>
  </div>
);

const TeamMemberCard = ({ role, icon, name, status, onViewProfile, avatar }) => {
  const initials = name ? name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() : '?';
  return (
    <div className="group flex flex-col justify-between p-4 rounded-xl border border-border bg-card hover:bg-foreground/[0.005] hover:border-primary/20 transition-all duration-300 shadow-sm min-h-[110px]">
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary/20 to-blue-500/25 border border-primary/20 flex items-center justify-center text-primary font-black text-xs overflow-hidden">
            {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : <span>{initials}</span>}
          </div>
          {status === 'confirmed' && (
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card animate-pulse" title="Confirmed" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[9px] font-black uppercase tracking-widest text-primary/70 mb-0.5 flex items-center gap-1.5">
            <span className="opacity-80">{icon}</span> {role}
          </p>
          <p className={`text-xs font-black truncate leading-tight ${name ? 'text-foreground' : 'text-foreground-muted/40 italic'}`}>
            {name || 'Not Assigned'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60 mt-2">
        <span className={`inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${!status
          ? 'text-foreground-muted bg-foreground/5 border-border/50'
          : status === 'confirmed'
            ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20'
            : 'text-amber-500 bg-amber-500/10 border-amber-500/20'
          }`}>
          {!status ? 'Unassigned' : status === 'confirmed' ? 'Confirmed' : 'Pending'}
        </span>
        {onViewProfile && name && (
          <button
            onClick={onViewProfile}
            className="text-[9px] font-black uppercase tracking-wider text-foreground-muted hover:text-primary transition-colors flex items-center gap-0.5 cursor-pointer"
          >
            Profile <ChevronRight size={10} />
          </button>
        )}
      </div>
    </div>
  );
};

/* fallback/helper wrench icon since hardhat is in react-icons */
const WrenchIcon = ({ size, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);

// ─── Lifecycle Stepper ────────────────────────────────────────────────────────
const LIFECYCLE_STEPS = [
  { key: "legal_verification", tab: "legal", label: "Legal Verification", icon: <FileSignature size={13} />, desc: "Land documents & ownership verification" },
  { key: "site_survey", tab: "survey", label: "Site Survey", icon: <Ruler size={13} />, desc: "Feasibility & site assessment" },
  { key: "design_permit", tab: "design", label: "Design & Permit", icon: <Compass size={13} />, desc: "Blueprint plans & Naksa Pass" },
  { key: "boq_estimation", tab: "boq", label: "BOQ / Estimation", icon: <Calculator size={13} />, desc: "Bill of quantities & costing" },
  { key: "construction", tab: "overview", label: "Construction", icon: <Layers size={13} />, desc: "Execution via Gantt timeline" },
  { key: "inspection", tab: "inspection", label: "Stage Inspections", icon: <ClipboardCheck size={13} />, desc: "4-stage quality checkpoint" },
  { key: "completed", tab: "completion", label: "Completion", icon: <Award size={13} />, desc: "Nirman Sampanna & certificate" },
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
    done: { bar: "bg-emerald-500", dot: "bg-emerald-500 border-emerald-500", text: "text-emerald-500", chip: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", label: "Approved" },
    active: { bar: "bg-primary", dot: "bg-primary border-primary ring-4 ring-primary/20", text: "text-primary", chip: "text-primary bg-primary/10 border-primary/20 animate-pulse", label: "In Progress" },
    rejected: { bar: "bg-red-500", dot: "bg-red-500 border-red-500", text: "text-red-500", chip: "text-red-500 bg-red-500/10 border-red-500/20", label: "Rejected" },
    locked: { bar: "bg-foreground/10", dot: "border-border bg-foreground/5", text: "text-foreground-muted", chip: "text-foreground-muted bg-foreground/5 border-border", label: "Pending" },
  };

  const doneCount = LIFECYCLE_STEPS.filter((s, i) => getStepStatus(s, i) === "done").length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* Header / Metric */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div>
          <h3 className="font-black text-sm uppercase tracking-widest text-foreground flex items-center gap-2 select-none">
            <Workflow size={13} className="text-primary" /> Operational Stage Checklist
          </h3>
          <p className="text-xs text-foreground-muted mt-1">Sequential construction phases from estimation to handoff</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-black uppercase tracking-widest text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-md">
            {doneCount} of {LIFECYCLE_STEPS.length} Phases Verified
          </span>
        </div>
      </div>

      {/* Flat progress bar */}
      <div className="h-2 bg-foreground/5 rounded-full overflow-hidden border border-border/50">
        <div
          className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-700 relative overflow-hidden"
          style={{ width: `${(doneCount / LIFECYCLE_STEPS.length) * 100}%` }}
        >
          <div className="absolute inset-0 bg-white/10 w-full h-full animate-[shimmer_2s_infinite] -skew-x-12" />
        </div>
      </div>

      {/* Checklist items */}
      <div className="divide-y divide-border/60 border border-border/60 rounded-2xl overflow-hidden bg-card shadow-sm">
        {LIFECYCLE_STEPS.map((step, idx) => {
          const status = getStepStatus(step, idx);
          const cfg = stepConfig[status];

          return (
            <div
              key={step.key}
              className={`p-5 flex items-center gap-5 transition-all duration-200 ${status === "active" ? "bg-primary/[0.01]" :
                status === "done" ? "bg-emerald-500/[0.005]" :
                  "bg-card"
                }`}
            >
              {/* Step number / dot */}
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-black transition-all ${cfg.dot} ${cfg.text}`}>
                {status === "done" ? <CheckCircle2 size={14} /> : idx + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className={`font-black text-xs uppercase tracking-wider ${cfg.text}`}>{step.label}</span>
                  <span className={`inline-flex items-center text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${cfg.chip}`}>
                    {cfg.label}
                  </span>
                </div>
                <p className="text-xs text-foreground-muted mt-1">{step.desc}</p>
              </div>

              {/* Go to phase button */}
              {status !== "locked" && (
                <button
                  onClick={() => onGoTo(step.tab)}
                  className={`shrink-0 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all shadow-sm cursor-pointer active:scale-95 ${status === "active"
                    ? "border-primary/30 text-primary hover:bg-primary/10 bg-primary/5"
                    : status === "done"
                      ? "border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/10 bg-emerald-500/5"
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

