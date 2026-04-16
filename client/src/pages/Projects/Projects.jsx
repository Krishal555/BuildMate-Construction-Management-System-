import React, { useEffect, useState, useCallback, useContext } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaPlus,
  FaCalendarAlt,
  FaLayerGroup,
  FaMoneyBillWave,
  FaTrash,
  FaEdit,
  FaChevronRight,
  FaHardHat,
  FaClock,
  FaCheckCircle,
  FaExclamationCircle,
} from "react-icons/fa";
import { Construction } from "lucide-react";

import Loading from "../../components/ui/loading/loading.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

import { getProjects, deleteProject } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";

/* ─── status config ─── */
const STATUS_MAP = {
  "in progress": {
    label: "In Progress",
    dot: "bg-amber-500",
    pill: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    icon: <FaClock />,
  },
  completed: {
    label: "Completed",
    dot: "bg-emerald-500",
    pill: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    icon: <FaCheckCircle />,
  },
  planned: {
    label: "Planned",
    dot: "bg-blue-500",
    pill: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    icon: <FaCalendarAlt />,
  },
};

const getStatus = (status = "") =>
  STATUS_MAP[status.toLowerCase()] ?? {
    label: status || "Unknown",
    dot: "bg-foreground/30",
    pill: "bg-foreground/5 text-foreground-muted border-border",
    icon: <FaExclamationCircle />,
  };

/* ─── stat card ─── */
const StatCard = ({ icon, label, value }) => (
  <div className="card flex items-center gap-4 p-5 border border-border rounded-2xl bg-card hover:border-primary/30 transition-colors duration-200">
    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-lg shrink-0">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xl font-black text-foreground leading-none truncate">{value}</p>
      <p className="text-xs font-medium text-foreground-muted mt-0.5 uppercase tracking-wider">{label}</p>
    </div>
  </div>
);

/* ═══════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════ */
const Projects = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { viewProfile } = useUserProfile();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [projectToDelete, setProjectToDelete] = useState(null);

  /* ─── fetch ─── */
  const fetchProjects = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const data = await getProjects(token);
      if (data?.success === false || data?.error) {
        setError(data.error || data.message || "Failed to load projects.");
      } else {
        setProjects(data?.data || []);
      }
    } catch {
      setError("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  /* ─── delete ─── */
  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await deleteProject(token, id);
      if (res?.error) {
        setNotification({ message: res.error, type: "error" });
      } else {
        setNotification({ message: "Project deleted.", type: "success" });
        setProjectToDelete(null);
        fetchProjects();
      }
    } catch {
      setNotification({ message: "Delete failed.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  /* ─── stats ─── */
  const totalBudget = projects.reduce((s, p) => s + (p.budget || 0), 0);
  const activeCount = projects.filter((p) => p.status === "In Progress").length;

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700" style={{ fontFamily: "'DM Sans', sans-serif" }}>

      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-border">
        <div className="space-y-1">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary">
            Portfolio
          </p>
          <h1 className="text-3xl font-black tracking-tight text-foreground leading-none">
            Projects
          </h1>
        </div>

        {user?.role !== "client" && (
          <button
            onClick={() => navigate("/dashboard/projects/create")}
            className="btn btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl shadow-md shadow-primary/20 hover:shadow-primary/30 transition-shadow active:scale-95"
          >
            <FaPlus size={12} /> New Project
          </button>
        )}
      </div>

      {/* ── STATS ── */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="animate-in fade-in slide-in-from-left-4 duration-700 delay-100 fill-mode-both">
          <StatCard icon={<FaLayerGroup />} label="Total Projects" value={projects.length} />
        </div>
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
          <StatCard icon={<FaHardHat />} label="Active Now" value={activeCount} />
        </div>
        <div className="animate-in fade-in slide-in-from-right-4 duration-700 delay-300 fill-mode-both">
          <StatCard icon={<FaMoneyBillWave />} label="Total Budget" value={`NPR ${totalBudget.toLocaleString()}`} />
        </div>
      </div>

      {/* ── NOTIFICATIONS ── */}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {loading && <Loading message="Loading projects…" />}

      {/* ── GRID ── */}
      {!loading && (
        projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 rounded-2xl border border-dashed border-border bg-foreground/[0.02]">
            <Construction size={40} className="text-foreground-muted opacity-30" />
            <div className="text-center space-y-1">
              <p className="font-bold text-foreground">No projects yet</p>
              <p className="text-sm text-foreground-muted">Create your first project to get started.</p>
            </div>
            {user?.role !== "client" && (
              <button
                onClick={() => navigate("/dashboard/projects/create")}
                className="btn btn-primary flex items-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl mt-2"
              >
                <FaPlus size={11} /> Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project, idx) => (
              <div 
                key={project._id} 
                className="animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both"
                style={{ animationDelay: `${(idx % 6) * 100 + 400}ms` }}
              >
                <ProjectCard
                  project={project}
                  userRole={user?.role}
                  onView={() => navigate(`/dashboard/projects/${project._id}`)}
                  onEdit={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                  onDelete={() => setProjectToDelete(project)}
                  onViewProfile={viewProfile}
                />
              </div>
            ))}
          </div>
        )
      )}

      {/* ── DELETE MODAL ── */}
      {projectToDelete && (
        <DeleteModal
          title={projectToDelete.title}
          onCancel={() => setProjectToDelete(null)}
          onConfirm={() => handleDelete(projectToDelete._id)}
        />
      )}

      {/* ── TOAST ── */}
      {notification.message && (
        notification.type === "error"
          ? <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
          : <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════
   PROJECT CARD
═══════════════════════════════════════════ */
const ProjectCard = ({ project, userRole, onView, onEdit, onDelete, onViewProfile }) => {
  const status = getStatus(project.status);

  return (
    <div className="card group relative flex flex-col bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-2 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]">

      {/* top accent bar */}
      <div className={`h-[3px] w-full ${status.dot}`} />

      <div className="flex flex-col flex-1 p-5 gap-4">

        {/* ── row 1: status + actions ── */}
        <div className="flex items-center justify-between">
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${status.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>

          {userRole !== "client" && (
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
              <button
                onClick={onEdit}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-foreground/8 text-foreground-muted hover:text-primary transition-colors"
                aria-label="Edit"
              >
                <FaEdit size={12} />
              </button>
              <button
                onClick={onDelete}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-rose-500/10 text-foreground-muted hover:text-rose-500 transition-colors"
                aria-label="Delete"
              >
                <FaTrash size={12} />
              </button>
            </div>
          )}
        </div>

        {/* ── row 2: title + description ── */}
        <div className="space-y-1.5 flex-1">
          <h2
            className="font-black text-base text-foreground leading-snug cursor-pointer hover:text-primary transition-colors line-clamp-2"
            onClick={onView}
          >
            {project.title}
          </h2>
          <p className="text-sm text-foreground-muted leading-relaxed line-clamp-2">
            {project.description || "No description provided."}
          </p>
        </div>

        {/* ── row 3: meta ── */}
        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border/60">
          <div className="space-y-0.5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground-muted">Budget</p>
            <p className="text-sm font-bold text-foreground truncate">
              NPR {project.budget?.toLocaleString() ?? "—"}
            </p>
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground-muted">Start Date</p>
            <p className="text-sm font-bold text-foreground">
              {project.startDate
                ? new Date(project.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : "TBD"}
            </p>
          </div>
        </div>

        {/* ── row 4: footer ── */}
        <button
          onClick={onView}
          className="flex items-center justify-between w-full text-xs font-bold text-foreground-muted hover:text-primary transition-colors group/footer"
        >
          <span className="truncate">
            {project.user?.name ? (
              <>
                Managed by{" "}
                <span
                  className="font-black text-foreground cursor-pointer hover:text-primary transition-colors underline decoration-primary/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewProfile(project.user?._id || project.user);
                  }}
                >
                  {project.user.name}
                </span>
              </>
            ) : (
              "View Project"
            )}
          </span>
          <FaChevronRight
            size={11}
            className="shrink-0 group-hover/footer:translate-x-0.5 transition-transform"
          />
        </button>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════
   DELETE MODAL
═══════════════════════════════════════════ */
const DeleteModal = ({ title, onCancel, onConfirm }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
    <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
      <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
        <FaTrash size={16} />
      </div>
      <div className="space-y-1">
        <p className="font-black text-foreground text-lg">Delete Project</p>
        <p className="text-sm text-foreground-muted leading-relaxed">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-foreground">"{title}"</span>?
          This action cannot be undone.
        </p>
      </div>
      <div className="flex gap-3 pt-1">
        <button
          onClick={onCancel}
          className="flex-1 btn text-sm font-bold py-2.5 rounded-xl border border-border hover:border-foreground/30 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold py-2.5 rounded-xl transition-colors active:scale-95"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
);

export default Projects;