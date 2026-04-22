import React, { useEffect, useState, useCallback, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaPlus, FaCalendarAlt, FaLayerGroup, FaMoneyBillWave,
  FaTrash, FaEdit, FaChevronRight, FaHardHat, FaClock,
  FaCheckCircle, FaExclamationCircle, FaSortAmountDown,
} from "react-icons/fa";
import {
  Search, LayoutGrid, LayoutList, Construction, ArrowUpDown,
  ChevronUp, ChevronDown, Minus
} from "lucide-react";

import Skeleton from "../../components/ui/Skeleton.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

import { getProjects, deleteProject } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";

/* ─── helpers ─── */
const STATUS_MAP = {
  "in progress": {
    label: "In Progress", dot: "bg-amber-500",
    pill: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  },
  completed: {
    label: "Completed", dot: "bg-emerald-500",
    pill: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  },
  planned: {
    label: "Planned", dot: "bg-blue-500",
    pill: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  },
  "on hold": {
    label: "On Hold", dot: "bg-rose-400",
    pill: "bg-rose-400/10 text-rose-400 border-rose-400/20",
  },
};
const getStatus = (s = "") => STATUS_MAP[s.toLowerCase()] ?? {
  label: s || "Unknown", dot: "bg-foreground/30",
  pill: "bg-foreground/5 text-foreground-muted border-border",
};
const fmt = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
const fmtNPR = (n) => `NPR ${(n || 0).toLocaleString()}`;

const STATUS_FILTERS = ["All", "Planned", "In Progress", "Completed", "On Hold"];
const SORT_OPTIONS = [
  { label: "Newest First", key: "newest" },
  { label: "Oldest First", key: "oldest" },
  { label: "Budget ↑", key: "budget_asc" },
  { label: "Budget ↓", key: "budget_desc" },
  { label: "Name A–Z", key: "name_az" },
];

const sortProjects = (list, key) => {
  const arr = [...list];
  switch (key) {
    case "oldest":       return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    case "budget_asc":   return arr.sort((a, b) => (a.budget || 0) - (b.budget || 0));
    case "budget_desc":  return arr.sort((a, b) => (b.budget || 0) - (a.budget || 0));
    case "name_az":      return arr.sort((a, b) => a.title.localeCompare(b.title));
    default:             return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

/* ─── skeleton row ─── */
const SkeletonRow = () => (
  <tr>
    {[1, 2, 3, 4, 5].map(i => (
      <td key={i} className="px-5 py-4">
        <Skeleton className="h-4 rounded" style={{ width: i === 1 ? "60%" : i === 2 ? "40%" : "50%" }} />
      </td>
    ))}
  </tr>
);

const SkeletonCard = () => (
  <div className="card flex flex-col gap-4 p-5">
    <div className="flex justify-between">
      <Skeleton className="h-5 w-20 rounded-lg" />
      <Skeleton className="h-5 w-8 rounded" />
    </div>
    <Skeleton className="h-6 w-3/4 rounded-lg" />
    <div className="space-y-2">
      <Skeleton className="h-3 w-full rounded" />
      <Skeleton className="h-3 w-4/5 rounded" />
    </div>
    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border">
      <Skeleton className="h-8 rounded-xl" />
      <Skeleton className="h-8 rounded-xl" />
    </div>
  </div>
);

/* ══════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════ */
const Projects = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { viewProfile } = useUserProfile();

  const [projects, setProjects]         = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting]         = useState(false);

  /* ─── controls ─── */
  const [search, setSearch]       = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [statusFilter, setStatus] = useState("All");
  const [sort, setSort]           = useState("newest");
  const [view, setView]           = useState("grid"); // "grid" | "table"
  const [sortOpen, setSortOpen]   = useState(false);
  const sortRef = useRef(null);

  // close sort dropdown on outside click
  useEffect(() => {
    const h = (e) => { if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(search), 280);
    return () => clearTimeout(t);
  }, [search]);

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
      setError("Failed to load projects. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  /* ─── delete ─── */
  const handleDelete = async (id) => {
    setDeleting(true);
    try {
      const token = localStorage.getItem("token");
      const res = await deleteProject(token, id);
      if (res?.error) {
        setNotification({ message: res.error, type: "error" });
      } else {
        setNotification({ message: "Project deleted successfully.", type: "success" });
        setProjectToDelete(null);
        fetchProjects();
      }
    } catch {
      setNotification({ message: "Delete failed. Please try again.", type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  /* ─── derived data ─── */
  const filtered = sortProjects(
    projects.filter(p => {
      const q = debouncedQ.toLowerCase();
      const matchQ = !q || p.title?.toLowerCase().includes(q) || p.location?.toLowerCase().includes(q) || p.user?.name?.toLowerCase().includes(q);
      const matchS = statusFilter === "All" || p.status?.toLowerCase() === statusFilter.toLowerCase();
      return matchQ && matchS;
    }),
    sort
  );

  const totalBudget  = projects.reduce((s, p) => s + (p.budget || 0), 0);
  const activeCount  = projects.filter(p => p.status?.toLowerCase() === "in progress").length;
  const currentSort  = SORT_OPTIONS.find(o => o.key === sort);

  /* ─── status count badges ─── */
  const statusCounts = STATUS_FILTERS.reduce((acc, s) => {
    acc[s] = s === "All" ? projects.length : projects.filter(p => p.status?.toLowerCase() === s.toLowerCase()).length;
    return acc;
  }, {});

  return (
    <div className="page-container space-y-6">

      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">Portfolio</p>
          <h1 className="text-2xl font-black tracking-tight text-foreground">Projects</h1>
          <p className="text-sm text-foreground-muted mt-0.5">
            {projects.length} projects · NPR {totalBudget.toLocaleString()} total budget
          </p>
        </div>
        {user?.role !== "client" && (
          <button
            onClick={() => navigate("/dashboard/projects/create")}
            className="btn btn-primary flex items-center gap-2 shrink-0"
          >
            <FaPlus size={11} /> New Project
          </button>
        )}
      </div>

      {/* ── SUMMARY STATS ── */}
      <div className="grid sm:grid-cols-3 gap-4">
        {loading
          ? [1,2,3].map(i => <div key={i} className="skeleton h-[72px] rounded-2xl" />)
          : [
              { icon: <FaLayerGroup />, label: "Total Projects",  value: projects.length },
              { icon: <FaHardHat />,    label: "Active Sites",    value: activeCount },
              { icon: <FaMoneyBillWave />, label: "Total Budget",  value: `NPR ${totalBudget.toLocaleString()}` },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-4 p-4 rounded-2xl border border-border bg-card">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-base shrink-0">
                  {s.icon}
                </div>
                <div>
                  <p className="text-lg font-black text-foreground leading-none">{s.value}</p>
                  <p className="text-[11px] text-foreground-muted uppercase tracking-wider mt-0.5">{s.label}</p>
                </div>
              </div>
            ))
        }
      </div>

      {/* ── NOTIFICATIONS ── */}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {notification.message && (
        notification.type === "error"
          ? <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
          : <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
      )}

      {/* ── CONTROLS: Search · Filter · Sort · View Toggle ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="search-wrapper flex-1 min-w-0">
          <Search size={14} className="search-icon" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, location, or manager…"
            className="text-sm"
            style={{ paddingLeft: "2.25rem", paddingTop: "0.625rem", paddingBottom: "0.625rem" }}
          />
        </div>

        {/* Sort dropdown */}
        <div className="relative" ref={sortRef}>
          <button
            onClick={() => setSortOpen(o => !o)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-border rounded-xl bg-card text-foreground-muted hover:text-foreground hover:border-primary/40 transition-all whitespace-nowrap"
          >
            <ArrowUpDown size={14} />
            {currentSort?.label}
          </button>
          {sortOpen && (
            <div className="absolute right-0 mt-1.5 z-20 w-48 bg-card border border-border rounded-xl shadow-xl overflow-hidden animate-slide-down">
              {SORT_OPTIONS.map(o => (
                <button
                  key={o.key}
                  onClick={() => { setSort(o.key); setSortOpen(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${sort === o.key ? "text-primary font-semibold bg-primary/5" : "text-foreground-muted hover:text-foreground hover:bg-foreground/5"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* View toggle */}
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === "grid" ? "active" : ""}`}
            onClick={() => setView("grid")}
            title="Grid view"
          >
            <LayoutGrid size={15} />
          </button>
          <button
            className={`view-toggle-btn ${view === "table" ? "active" : ""}`}
            onClick={() => setView("table")}
            title="Table view"
          >
            <LayoutList size={15} />
          </button>
        </div>
      </div>

      {/* ── STATUS FILTER PILLS ── */}
      <div className="filter-row">
        {STATUS_FILTERS.map(s => (
          <button
            key={s}
            className={`filter-pill ${statusFilter === s ? "active" : ""}`}
            onClick={() => setStatus(s)}
          >
            {s}
            <span className={`ml-1 text-[11px] font-black px-1.5 py-0.5 rounded-full ${statusFilter === s ? "bg-primary/20" : "bg-foreground/8"}`}>
              {statusCounts[s]}
            </span>
          </button>
        ))}
      </div>

      {/* ── RESULTS COUNT ── */}
      <p className="text-sm text-foreground-muted">
        Showing <span className="text-foreground font-semibold">{filtered.length}</span> of{" "}
        <span className="text-foreground font-semibold">{projects.length}</span> projects
      </p>

      {/* ════════════════════════
           TABLE VIEW
      ════════════════════════ */}
      {view === "table" && (
        <div className="table-wrapper">
          <table className="data-table table-sticky">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Budget</th>
                <th>Start Date</th>
                <th>Manager</th>
                {user?.role !== "client" && <th></th>}
              </tr>
            </thead>
            <tbody>
              {loading
                ? [1,2,3,4,5].map(i => <SkeletonRow key={i} />)
                : filtered.length === 0
                ? (
                  <tr>
                    <td colSpan={user?.role !== "client" ? 6 : 5} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2 text-foreground-muted">
                        <Construction size={32} className="opacity-25" />
                        <p className="font-semibold text-sm">No projects match your filters</p>
                        <p className="text-xs text-foreground-muted/60">Try adjusting your search or filter criteria</p>
                      </div>
                    </td>
                  </tr>
                )
                : filtered.map((project) => {
                  const st = getStatus(project.status);
                  return (
                    <tr
                      key={project._id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/dashboard/projects/${project._id}`)}
                    >
                      <td>
                        <div>
                          <p className="font-semibold text-foreground text-sm leading-snug">{project.title}</p>
                          {project.location && (
                            <p className="text-xs text-foreground-muted mt-0.5">{project.location}</p>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg border ${st.pill}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>
                      <td>
                        <span className="font-semibold text-foreground">{fmtNPR(project.budget)}</span>
                      </td>
                      <td className="text-foreground-muted">{fmt(project.startDate)}</td>
                      <td>
                        {project.user?.name
                          ? <button
                              className="text-foreground-muted hover:text-primary transition-colors text-sm"
                              onClick={e => { e.stopPropagation(); viewProfile(project.user?._id); }}
                            >
                              {project.user.name}
                            </button>
                          : <span className="text-foreground-muted">—</span>
                        }
                      </td>
                      {user?.role !== "client" && (
                        <td onClick={e => e.stopPropagation()}>
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() => navigate(`/dashboard/projects/edit/${project._id}`)}
                              className="p-2 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/8 transition-all"
                              title="Edit"
                            >
                              <FaEdit size={12} />
                            </button>
                            <button
                              onClick={() => setProjectToDelete(project)}
                              className="p-2 rounded-lg text-foreground-muted hover:text-rose-500 hover:bg-rose-500/8 transition-all"
                              title="Delete"
                            >
                              <FaTrash size={12} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      )}

      {/* ════════════════════════
           GRID VIEW
      ════════════════════════ */}
      {view === "grid" && (
        loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Construction size={28} /></div>
            <div>
              <p className="font-bold text-foreground text-base">No projects found</p>
              <p className="text-sm text-foreground-muted mt-1">
                {debouncedQ || statusFilter !== "All"
                  ? "Try adjusting your search or filter."
                  : "Create your first project to get started."}
              </p>
            </div>
            {user?.role !== "client" && !debouncedQ && statusFilter === "All" && (
              <button
                onClick={() => navigate("/dashboard/projects/create")}
                className="btn btn-primary flex items-center gap-2 text-xs mt-2"
              >
                <FaPlus size={11} /> Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((project, idx) => (
              <div
                key={project._id}
                className="animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-both"
                style={{ animationDelay: `${(idx % 9) * 60}ms` }}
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
          loading={deleting}
          onCancel={() => setProjectToDelete(null)}
          onConfirm={() => handleDelete(projectToDelete._id)}
        />
      )}
    </div>
  );
};

/* ══════════════════════════════════════════
   PROJECT CARD
══════════════════════════════════════════ */
const ProjectCard = ({ project, userRole, onView, onEdit, onDelete, onViewProfile }) => {
  const status = getStatus(project.status);
  const daysLeft = project.endDate
    ? Math.ceil((new Date(project.endDate) - new Date()) / 86400000)
    : null;

  return (
    <div className="card group relative flex flex-col bg-card border border-border rounded-3xl overflow-hidden hover:shadow-[0_45px_100px_rgba(0,0,0,0.3)] hover:-translate-y-2 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer" onClick={onView}>
      {/* accent layer */}
      <div className={`absolute top-0 right-0 w-32 h-32 -mr-16 -mt-16 rounded-full blur-3xl opacity-0 group-hover:opacity-10 transition-opacity duration-1000 ${status.dot}`} />

      <div className="flex flex-col flex-1 p-6 sm:p-7 gap-5 relative z-10">
        {/* row 1: status + actions */}
        <div className="flex items-center justify-between">
          <span className={`inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.15em] px-3 py-1.5 rounded-full border shadow-sm ${status.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot} animate-pulse`} />
            {status.label}
          </span>

          {userRole !== "client" && (
            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
              <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground/5 text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all" aria-label="Edit">
                <FaEdit size={12} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground/5 text-foreground-muted hover:text-rose-500 hover:bg-rose-500/10 transition-all" aria-label="Delete">
                <FaTrash size={12} />
              </button>
            </div>
          )}
        </div>

        {/* title + description */}
        <div className="space-y-2">
          <h2 className="font-black text-lg text-foreground leading-tight tracking-tight group-hover:text-primary transition-colors line-clamp-2">
            {project.title}
          </h2>
          {project.description && (
            <p className="text-sm text-foreground-muted/70 leading-relaxed line-clamp-2 font-medium">{project.description}</p>
          )}
        </div>

        {/* meta info */}
        <div className="grid grid-cols-2 gap-4 pt-5 border-t border-border/40">
          <div>
            <p className="text-foreground-muted text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">Portfolio Value</p>
            <p className="font-black text-foreground text-sm tracking-tight">{fmtNPR(project.budget)}</p>
          </div>
          <div className="text-right">
            <p className="text-foreground-muted text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">Target End</p>
            <p className="font-black text-foreground text-sm tracking-tight">{fmt(project.endDate)}</p>
          </div>
        </div>

        {/* footer with progress/deadline */}
        <div className="mt-auto pt-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                    <Construction size={10} />
                </div>
                {project.user?.name && (
                   <span className="text-[10px] font-bold text-foreground-muted truncate max-w-[100px]">
                        By <span className="text-foreground hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); onViewProfile(project.user?._id); }}>{project.user.name.split(' ')[0]}</span>
                   </span>
                )}
            </div>

            {daysLeft !== null && (
                <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${daysLeft < 0 ? "bg-rose-500/10 text-rose-500" : daysLeft < 14 ? "bg-amber-500/10 text-amber-500" : "bg-primary/5 text-primary"}`}>
                    {daysLeft < 0 ? "Overdue" : daysLeft === 0 ? "Due Today" : `${daysLeft} Days Left`}
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════
   DELETE MODAL
══════════════════════════════════════════ */
const DeleteModal = ({ title, loading, onCancel, onConfirm }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
    <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
      <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
        <FaTrash size={15} />
      </div>
      <div className="space-y-1">
        <p className="font-bold text-foreground text-lg">Delete Project?</p>
        <p className="text-sm text-foreground-muted leading-relaxed">
          You're about to permanently delete{" "}
          <span className="font-semibold text-foreground">"{title}"</span>. All associated data
          will be removed. This cannot be undone.
        </p>
      </div>
      <div className="flex gap-3 pt-1">
        <button
          onClick={onCancel}
          disabled={loading}
          className="flex-1 btn text-sm border border-border hover:border-foreground/30 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="flex-1 bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold py-2.5 rounded-xl transition-colors active:scale-95 disabled:opacity-50"
        >
          {loading ? "Deleting…" : "Delete"}
        </button>
      </div>
    </div>
  </div>
);

export default Projects;