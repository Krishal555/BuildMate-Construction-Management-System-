import React, { useEffect, useState, useCallback, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaPlus, FaLayerGroup, FaMoneyBillWave, FaTrash, FaEdit, FaHardHat
} from "react-icons/fa";
import { Search, LayoutGrid, LayoutList, Construction, ArrowUpDown, Clock, MapPin, CheckCircle2, Calendar, AlertCircle } from "lucide-react";

import Skeleton from "../../components/ui/Skeleton.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";

import { getProjects, deleteProject } from "../../services/dashboardService.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";

const STATUS_MAP = {
  "in progress": { label: "In Progress", badge: "badge-warning", icon: <Clock size={12} /> },
  completed: { label: "Completed", badge: "badge-success", icon: <CheckCircle2 size={12} /> },
  planned: { label: "Planned", badge: "badge-info", icon: <Calendar size={12} /> },
  "on hold": { label: "On Hold", badge: "badge-danger", icon: <AlertCircle size={12} /> },
};

const getStatus = (s = "") => STATUS_MAP[s.toLowerCase()] ?? { label: s || "Unknown", badge: "badge-neutral", icon: <Construction size={12} /> };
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
    case "oldest": return arr.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    case "budget_asc": return arr.sort((a, b) => (a.budget || 0) - (b.budget || 0));
    case "budget_desc": return arr.sort((a, b) => (b.budget || 0) - (a.budget || 0));
    case "name_az": return arr.sort((a, b) => a.title.localeCompare(b.title));
    default: return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

const Projects = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { viewProfile } = useUserProfile();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [statusFilter, setStatus] = useState("All");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(search), 280);
    return () => clearTimeout(t);
  }, [search]);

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

  const filtered = sortProjects(
    projects.filter(p => {
      const q = debouncedQ.toLowerCase();
      const matchQ = !q || p.title?.toLowerCase().includes(q) || p.location?.toLowerCase().includes(q) || p.user?.name?.toLowerCase().includes(q);
      const matchS = statusFilter === "All" || p.status?.toLowerCase() === statusFilter.toLowerCase();
      return matchQ && matchS;
    }),
    sort
  );

  const totalBudget = projects.reduce((s, p) => s + (p.budget || 0), 0);
  const activeCount = projects.filter(p => p.status?.toLowerCase() === "in progress").length;
  const currentSort = SORT_OPTIONS.find(o => o.key === sort);

  const statusCounts = STATUS_FILTERS.reduce((acc, s) => {
    acc[s] = s === "All" ? projects.length : projects.filter(p => p.status?.toLowerCase() === s.toLowerCase()).length;
    return acc;
  }, {});

  return (
    <div className="page-container space-y-8 py-6 animate-fade-in">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
        <div>
          <p className="data-label text-primary">Construction Management</p>
          <h1 className="text-4xl font-black tracking-tight text-foreground font-display uppercase">Portfolio</h1>
          <p className="text-sm text-foreground-muted mt-2">
            Managing <span className="font-bold text-foreground">{projects.length}</span> active developments · {fmtNPR(totalBudget)}
          </p>
        </div>
        {user?.role !== "client" && (
          <button onClick={() => navigate("/dashboard/projects/create")} className="btn btn-primary btn-lg shadow-glow">
            <FaPlus /> Create New Project
          </button>
        )}
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {loading ? [1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />) : (
          <>
            <div className="card-metric metric-primary">
              <div className="icon-md icon-primary mb-3"><FaLayerGroup /></div>
              <p className="data-label">Total Projects</p>
              <p className="data-value-xl">{projects.length}</p>
            </div>
            <div className="card-metric metric-warning">
              <div className="icon-md icon-warning mb-3"><FaHardHat /></div>
              <p className="data-label">Active Sites</p>
              <p className="data-value-xl">{activeCount}</p>
            </div>
            <div className="card-metric metric-success">
              <div className="icon-md icon-success mb-3"><FaMoneyBillWave /></div>
              <p className="data-label">Market Valuation</p>
              <p className="data-value-xl text-lg">NPR {(totalBudget / 10000000).toFixed(2)} Cr</p>
            </div>
          </>
        )}
      </div>

      {/* NOTIFICATIONS */}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {notification.message && (
        <div className="toast-container">
          <div className={`toast toast-${notification.type === 'error' ? 'error' : 'success'}`}>
            {notification.message}
          </div>
        </div>
      )}

      {/* SEARCH & FILTERS */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="search-wrapper flex-1">
          <Search size={18} className="search-icon" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter by name, location, or manager..."
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="relative" ref={sortRef}>
            <button onClick={() => setSortOpen(!sortOpen)} className="btn btn-secondary py-3">
              <ArrowUpDown size={14} /> {currentSort?.label}
            </button>
            {sortOpen && (
              <div className="dropdown absolute right-0 mt-2">
                {SORT_OPTIONS.map(o => (
                  <div key={o.key} onClick={() => { setSort(o.key); setSortOpen(false); }} className={`dropdown-item ${sort === o.key ? 'active' : ''}`}>
                    {o.label}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="view-toggle">
            <button onClick={() => setView("grid")} className={`view-toggle-btn ${view === "grid" ? "active" : ""}`}><LayoutGrid size={18} /></button>
            <button onClick={() => setView("table")} className={`view-toggle-btn ${view === "table" ? "active" : ""}`}><LayoutList size={18} /></button>
          </div>
        </div>
      </div>

      <div className="filter-row">
        {STATUS_FILTERS.map(s => (
          <button key={s} onClick={() => setStatus(s)} className={`filter-pill ${statusFilter === s ? "active" : ""}`}>
            {s} <span className="ml-1 opacity-50">{statusCounts[s]}</span>
          </button>
        ))}
      </div>

      {/* CONTENT */}
      {view === "table" ? (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project Detail</th>
                <th>Status</th>
                <th>Budget</th>
                <th>Kickoff</th>
                <th>PM</th>
                {user?.role !== "client" && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? [1, 2, 3, 4, 5].map(i => (
                <tr key={i}>
                  <td colSpan={6}><Skeleton className="h-6 w-full" /></td>
                </tr>
              )) : filtered.map(p => (
                <tr key={p._id} onClick={() => navigate(`/dashboard/projects/${p._id}`)} className="cursor-pointer">
                  <td>
                    <p className="data-value">{p.title}</p>
                    <p className="text-xs text-foreground-muted">{p.location || "N/A"}</p>
                  </td>
                  <td><span className={`badge ${getStatus(p.status).badge}`}>{getStatus(p.status).label}</span></td>
                  <td className="data-value-mono">{fmtNPR(p.budget)}</td>
                  <td className="text-foreground-muted text-sm">{fmt(p.startDate)}</td>
                  <td>
                    <button onClick={e => { e.stopPropagation(); viewProfile(p.user?._id); }} className="text-primary font-bold hover:underline">
                      {p.user?.name?.split(' ')[0] || "—"}
                    </button>
                  </td>
                  {user?.role !== "client" && (
                    <td onClick={e => e.stopPropagation()}>
                      <div className="flex gap-1">
                        <button onClick={() => navigate(`/dashboard/projects/edit/${p._id}`)} className="btn btn-icon btn-icon-sm btn-ghost"><FaEdit /></button>
                        <button onClick={() => setProjectToDelete(p)} className="btn btn-icon btn-icon-sm btn-ghost hover:text-danger"><FaTrash /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? [1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64 rounded-3xl" />) :
            filtered.map((p, i) => (
              <div
                key={p._id}
                className="card group animate-fade-up"
                style={{ animationDelay: `${i * 50}ms` }}
                onClick={() => navigate(`/dashboard/projects/${p._id}`)}
              >
                <div className="flex justify-between items-start mb-4">
                  <span className={`badge ${getStatus(p.status).badge} badge-lg`}>
                    {getStatus(p.status).icon} <span className="ml-2">{getStatus(p.status).label}</span>
                  </span>
                  {user?.role !== "client" && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/projects/edit/${p._id}`) }} className="btn btn-icon btn-icon-sm btn-secondary"><FaEdit size={12} /></button>
                    </div>
                  )}
                </div>

                <h3 className="text-xl font-black text-foreground mb-2 group-hover:text-primary transition-colors">{p.title}</h3>
                <p className="text-sm text-foreground-muted line-clamp-2 mb-6">{p.description || "No project overview available."}</p>

                <div className="grid grid-cols-2 gap-4 py-4 border-t border-border">
                  <div>
                    <p className="data-label">Valuation</p>
                    <p className="data-value-mono text-primary">{fmtNPR(p.budget)}</p>
                  </div>
                  <div className="text-right">
                    <p className="data-label">Kickoff</p>
                    <p className="data-value">{fmt(p.startDate)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2">
                    <div className="avatar avatar-sm bg-primary text-white">{p.user?.name?.charAt(0)}</div>
                    <span className="text-xs font-bold">{p.user?.name?.split(' ')[0]}</span>
                  </div>
                  <div className="badge badge-neutral">{p.location || "Main Site"}</div>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {projectToDelete && (
        <div className="modal-overlay">
          <div className="modal-content max-w-sm">
            <h3 className="text-xl font-black mb-2">Delete Project?</h3>
            <p className="text-foreground-muted mb-6">Are you sure you want to permanently remove <span className="text-foreground font-bold">{projectToDelete.title}</span>?</p>
            <div className="modal-footer">
              <button onClick={() => setProjectToDelete(null)} className="btn btn-secondary">Cancel</button>
              <button onClick={() => handleDelete(projectToDelete._id)} disabled={deleting} className="btn btn-danger">
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;