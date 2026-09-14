import React, { useEffect, useState, useCallback, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  LayoutGrid,
  LayoutList,
  Construction,
  ArrowUpDown,
  Clock,
  MapPin,
  CheckCircle2,
  Calendar,
  AlertCircle,
  FolderOpen,
  DollarSign,
  TrendingUp,
  HardHat,
  ChevronDown,
  Edit2,
  Trash2,
  ArrowUpRight
} from "lucide-react";

import Skeleton from "../../components/ui/Skeleton.jsx";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Table from "../../components/ui/Table.jsx";
import Card from "../../components/ui/Card.jsx";

import { getProjects, deleteProject, getUserInvitations } from "../../services/dashboardService.js";
import { usePermissions } from "../../hooks/usePermissions.js";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useUserProfile } from "../../context/UserProfileContext.jsx";

const STATUS_MAP = {
  "in progress": {
    label: "In Progress",
    styles: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
    icon: <Clock size={12} className="shrink-0" />
  },
  completed: {
    label: "Completed",
    styles: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
    icon: <CheckCircle2 size={12} className="shrink-0" />
  },
  planned: {
    label: "Planned",
    styles: "bg-blue-500/10 text-blue-500 border border-blue-500/20",
    icon: <Calendar size={12} className="shrink-0" />
  },
  "on hold": {
    label: "On Hold",
    styles: "bg-rose-500/10 text-rose-500 border border-rose-500/20",
    icon: <AlertCircle size={12} className="shrink-0" />
  },
};

const getStatus = (s = "") => STATUS_MAP[s.toLowerCase()] ?? {
  label: s || "Unknown",
  styles: "bg-foreground/5 text-foreground-muted border border-border",
  icon: <Construction size={12} className="shrink-0" />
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
  const { canPerform } = usePermissions();
  const { viewProfile } = useUserProfile();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // Store user invitations separately
  const [userInvitations, setUserInvitations] = useState([]);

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

// Fetch projects and user invitations together
const fetchProjects = useCallback(async () => {
  if (!user) return;
  setLoading(true);
  setError("");
  try {
    const token = localStorage.getItem("token");
    const [projRes, inviteRes] = await Promise.all([
      getProjects(token),
      getUserInvitations(token),
    ]);
    if (projRes?.success === false || projRes?.error) {
      setError(projRes.error || projRes.message || "Failed to load projects.");
    } else {
      setProjects(projRes?.data || []);
    }
    if (inviteRes?.success === false || inviteRes?.error) {
      console.warn("Failed to fetch user invitations", inviteRes);
      setUserInvitations([]);
    } else {
      setUserInvitations(inviteRes?.data || []);
    }
  } catch {
    setError("Failed to load projects. Please try again.");
  } finally {
    setLoading(false);
  }
}, [user]);

  // Refetch projects when invitation status changes (e.g., after accepting an invite)
  useEffect(() => {
    const handleInvitationChange = () => {
      fetchProjects();
    };
    window.addEventListener("invitationStatusChanged", handleInvitationChange);
    return () => window.removeEventListener("invitationStatusChanged", handleInvitationChange);
  }, [fetchProjects]);

  // Initial load of projects when component mounts or user changes
  useEffect(() => {
    if (user) {
      fetchProjects();
    } else {
      setProjects([]);
    }
  }, [user, fetchProjects]);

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

const visibleProjects = projects.filter(p => {
  if (p.owner && p.owner.toString() === user._id.toString()) return true;
  return userInvitations.some(inv =>
    inv.projectId && inv.projectId._id && inv.projectId._id.toString() === p._id.toString() &&
    inv.status?.toLowerCase() === "accepted"
  );
});

  const filtered = sortProjects(
    visibleProjects.filter(p => {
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
    <div className="space-y-6 max-w-7xl mx-auto py-2 animate-in fade-in duration-700">

      {/* NOTIFICATIONS TOAST */}
      {error && <ErrorNotification message={error} onClose={() => setError("")} />}
      {notification.message && (
        <div className="fixed bottom-5 right-5 z-[60] animate-in slide-in-from-bottom-5 duration-300">
          <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">Overview</p>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground">Projects Directory</h1>
          <p className="text-xs text-foreground-muted mt-1 font-medium">
            Tracking <span className="text-foreground font-bold">{projects.length}</span> ongoing project sites
          </p>
        </div>
        {canPerform("create") && (
          <Button
            onClick={() => navigate("/dashboard/projects/create")}
            className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-white text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-lg shadow-primary/25 hover:shadow-primary/35 transition-all duration-300 shrink-0"
          >
            <Plus size={14} /> Create New Project
          </Button>
        )}
      </div>

      {/* ENTERPRISE METRICS BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {loading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)
        ) : (
          <>
            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-border/80 transition-all duration-300 select-none">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <FolderOpen size={18} />
              </div>
              <div>
                <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest leading-none mb-1">Total Projects</p>
                <p className="text-xl font-black text-foreground">{projects.length} Total</p>
              </div>
            </div>

            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-border/80 transition-all duration-300 select-none">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                <HardHat size={18} />
              </div>
              <div>
                <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest leading-none mb-1">Active Projects</p>
                <p className="text-xl font-black text-foreground">{activeCount} Sites</p>
              </div>
            </div>

            <div className="bg-card border border-border p-5 rounded-2xl shadow-sm flex items-center gap-4 hover:border-border/80 transition-all duration-300 select-none">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-[9px] font-black text-foreground-muted uppercase tracking-widest leading-none mb-1">Combined Budget</p>
                <p className="text-xl font-black text-foreground">NPR {(totalBudget / 10000000).toFixed(2)} Cr</p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* UNIFIED TOOLBAR CONTAINER */}
      <div className="bg-card border border-border p-3.5 rounded-2xl shadow-sm space-y-3.5 select-none">
        {/* Search, Sort, View Controls Row */}
        <div className="flex flex-col md:flex-row gap-3">
          {/* Spotlight Search input */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title or location parameters..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-foreground/[0.015] hover:bg-foreground/[0.035] focus:bg-background outline-none text-xs font-semibold text-foreground placeholder-foreground-muted transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Sorting Dropdown trigger */}
            <div className="relative" ref={sortRef}>
              <button
                onClick={() => setSortOpen(!sortOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-foreground/[0.015] hover:bg-foreground/[0.035] text-foreground-muted hover:text-foreground text-xs font-bold transition-all cursor-pointer h-9 active:scale-[0.98]"
              >
                <ArrowUpDown size={13} /> <span>Sort: {currentSort?.label}</span> <ChevronDown size={11} />
              </button>

              {sortOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-card shadow-xl p-1 z-20 animate-in fade-in slide-in-from-top-2 duration-200">
                  {SORT_OPTIONS.map(o => (
                    <button
                      key={o.key}
                      onClick={() => { setSort(o.key); setSortOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${sort === o.key
                        ? "bg-primary/10 text-primary"
                        : "text-foreground-muted hover:text-foreground hover:bg-foreground/5"
                        }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Layout view toggle buttons */}
            <div className="flex items-center rounded-xl border border-border p-0.5 bg-foreground/[0.015]">
              <button
                onClick={() => setView("grid")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${view === "grid" ? "bg-card text-primary shadow-sm" : "text-foreground-muted hover:text-foreground"
                  }`}
                title="Grid view"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                onClick={() => setView("table")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${view === "table" ? "bg-card text-primary shadow-sm" : "text-foreground-muted hover:text-foreground"
                  }`}
                title="List view"
              >
                <LayoutList size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal scrollable dynamic filter pills row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar border-t border-border/50 pt-3">
          {STATUS_FILTERS.map(s => {
            const isSelected = statusFilter === s;
            const count = statusCounts[s];
            return (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer border shrink-0 ${isSelected
                  ? "bg-primary/15 border-primary/20 text-primary"
                  : "bg-foreground/[0.01] border-border/60 text-foreground-muted hover:border-primary/25 hover:text-foreground"
                  }`}
              >
                <span>{s}</span>
                <span className={`inline-flex items-center justify-center min-w-[15px] h-[15px] rounded-full text-[9px] font-black px-1 ${isSelected ? "bg-primary text-white" : "bg-foreground/5 text-foreground-muted"
                  }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* FILTER MATCH METRICS */}
      {filtered.length === 0 && !loading ? (
        <div className="bg-card border border-border rounded-2xl p-16 flex flex-col items-center justify-center text-center gap-4 animate-in zoom-in-95 duration-400">
          <div className="w-12 h-12 rounded-full bg-foreground/5 flex items-center justify-center text-foreground-muted">
            <FolderOpen size={22} />
          </div>
          <div>
            <h3 className="text-sm font-black text-foreground">No matching projects</h3>
            <p className="text-xs text-foreground-muted mt-1 max-w-sm leading-normal">
              We couldn't find any developments matching your filters. Try updating your search keyword or selecting a different status filter.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => { setSearch(""); setStatus("All"); }}
            className="text-[10px] font-black uppercase tracking-wider py-2 px-4 rounded-xl border-border/80"
          >
            Reset Filters
          </Button>
        </div>
      ) : view === "table" ? (
        /* TABLE LIST VIEWPORT */
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <Table columns={canPerform("edit") || canPerform("delete") ? ["Project Title", "Current Status", "Budget Valuation", "Kickoff", "Created By", "Actions"] : ["Project Title", "Current Status", "Budget Valuation", "Kickoff", "Created By"]}>
            {loading ? (
              [1, 2, 3, 4, 5].map(i => (
                <tr key={i}>
                  <td colSpan={6}><Skeleton className="h-6 w-full rounded" /></td>
                </tr>
              ))
            ) : (
              filtered.map(p => {
                const s = getStatus(p.status);

                // Dynamic construction completion simulation
                const progressPct = p.status?.toLowerCase() === "completed" ? 100
                  : p.status?.toLowerCase() === "in progress" ? 65
                    : p.status?.toLowerCase() === "on hold" ? 35
                      : 15;

                const progressColor = p.status?.toLowerCase() === "completed" ? "bg-emerald-500"
                  : p.status?.toLowerCase() === "in progress" ? "bg-amber-500"
                    : p.status?.toLowerCase() === "on hold" ? "bg-rose-500"
                      : "bg-blue-500";

                return (
                  <tr
                    key={p._id}
                    onClick={() => navigate(`/dashboard/projects/${p._id}`)}
                    className="cursor-pointer hover:bg-foreground/[0.015] transition-colors group/row"
                  >
                    <td className="px-5 py-4 align-middle">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-black text-foreground group-hover/row:text-primary transition-colors">{p.title}</p>
                        <ArrowUpRight size={11} className="opacity-0 group-hover/row:opacity-100 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 transition-all duration-300 text-primary shrink-0" />
                      </div>
                      <p className="text-[10px] font-semibold text-foreground-muted flex items-center gap-1 mt-0.5"><MapPin size={9} /> {p.location || "N/A"}</p>
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <div className="flex flex-col gap-1.5 min-w-[120px] select-none">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider self-start ${s.styles}`}>
                          {s.icon} <span>{s.label}</span>
                        </span>
                        <div className="flex items-center gap-2 pr-4">
                          <div className="flex-1 h-1 bg-foreground/5 border border-border/20 rounded-full overflow-hidden relative">
                            <div className={`h-full ${progressColor} rounded-full`} style={{ width: `${progressPct}%` }} />
                          </div>
                          <span className="text-[9px] font-mono font-bold text-foreground-muted shrink-0">{progressPct}%</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-middle font-mono text-xs font-black text-foreground">{fmtNPR(p.budget)}</td>
                    <td className="px-5 py-4 align-middle text-foreground-muted text-xs font-bold">{fmt(p.startDate)}</td>
                    <td className="px-5 py-4 align-middle">
                      <button
                        onClick={e => { e.stopPropagation(); viewProfile(p.user?._id); }}
                        className="flex items-center gap-2 text-left focus:outline-none group/avatar cursor-pointer"
                      >
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-primary/20 to-blue-500/25 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0">
                          {p.user?.profilePicture ? (
                            <img src={p.user.profilePicture} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-primary font-black text-[9px]">{p.user?.name?.charAt(0)?.toUpperCase()}</span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-foreground group-hover/avatar:text-primary transition-colors">
                          {p.user?.name?.split(' ')[0] || "—"}
                        </span>
                      </button>
                    </td>
                    {(canPerform("edit", p) || canPerform("delete", p)) && (
                      <td className="px-5 py-4 align-middle" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1 opacity-60 group-hover/row:opacity-100 transition-opacity">
                          <button
                            onClick={() => navigate(`/dashboard/projects/edit/${p._id}`)}
                            className="p-2 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all cursor-pointer active:scale-90"
                            title="Edit details"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => setProjectToDelete(p)}
                            className="p-2 rounded-lg text-foreground-muted hover:text-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer active:scale-90"
                            title="Delete project"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </Table>
        </div>
      ) : (
        /* GRID CARD VIEWPORT */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            [1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64 rounded-2xl" />)
          ) : (
            filtered.map((p, i) => {
              const s = getStatus(p.status);

              // Dynamic construction completion simulation
              const progressPct = p.status?.toLowerCase() === "completed" ? 100
                : p.status?.toLowerCase() === "in progress" ? 65
                  : p.status?.toLowerCase() === "on hold" ? 35
                    : 15;

              const progressColor = p.status?.toLowerCase() === "completed" ? "bg-emerald-500 shadow-emerald-500/20"
                : p.status?.toLowerCase() === "in progress" ? "bg-amber-500 shadow-amber-500/20"
                  : p.status?.toLowerCase() === "on hold" ? "bg-rose-500 shadow-rose-500/20"
                    : "bg-blue-500 shadow-blue-500/20";

              return (
                <div
                  key={p._id}
                  onClick={() => navigate(`/dashboard/projects/${p._id}`)}
                  className="group rounded-2xl border border-border bg-card p-6 shadow-sm hover:shadow-md hover:border-primary/30 hover:bg-foreground/[0.005] transition-all duration-300 flex flex-col justify-between min-h-[300px] relative cursor-pointer animate-in fade-in slide-in-from-bottom-4"
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  {/* Top Header Row */}
                  <div className="flex justify-between items-center gap-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${s.styles}`}>
                      {s.icon} <span>{s.label}</span>
                    </span>

                    {(canPerform("edit", p) || canPerform("delete", p)) ? (
                      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-background border border-border rounded-lg p-0.5 shadow-sm">
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/dashboard/projects/edit/${p._id}`); }}
                          className="p-1.5 rounded-md text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all cursor-pointer active:scale-90"
                          title="Edit details"
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setProjectToDelete(p); }}
                          className="p-1.5 rounded-md text-foreground-muted hover:text-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer active:scale-90"
                          title="Delete project"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    )}
                  </div>

                  {/* Title & Description Container */}
                  <div className="mt-4 flex-1">
                    <h3 className="text-base font-black text-foreground leading-tight group-hover:text-primary transition-colors line-clamp-1 flex items-center gap-1.5">
                      <span>{p.title}</span>
                      <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300 text-primary shrink-0" />
                    </h3>
                    <p className="text-xs text-foreground-muted mt-1.5 leading-relaxed line-clamp-2">
                      {p.description || "No project overview description available."}
                    </p>
                  </div>

                  {/* Dynamic Progress Indicator Bar */}
                  <div className="mt-4 space-y-1.5 select-none">
                    <div className="flex items-center justify-between text-[10px] font-bold text-foreground-muted">
                      <span>Completion Progress</span>
                      <span className="text-foreground font-mono">{progressPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-foreground/5 border border-border/30 rounded-full overflow-hidden relative">
                      <div
                        className={`h-full ${progressColor} rounded-full shadow-[0_0_10px_rgba(0,0,0,0.1)] transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* High-Fidelity Two-Column Icon Grid Info Panel */}
                  <div className="grid grid-cols-2 gap-4 py-3 border-t border-border/60 mt-5 bg-foreground/[0.005] rounded-xl px-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                        <DollarSign size={13} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-widest text-foreground-muted leading-none mb-1">Budget</p>
                        <p className="font-mono text-[10px] font-black text-foreground truncate">{fmtNPR(p.budget)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-l border-border/40 pl-3">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                        <Calendar size={13} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[8px] font-black uppercase tracking-widest text-foreground-muted leading-none mb-1">Kickoff</p>
                        <p className="text-[10px] font-black text-foreground truncate">{fmt(p.startDate)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer row */}
                  <div className="flex items-center justify-between border-t border-border/50 pt-4 mt-4 select-none">
                    <button
                      onClick={e => { e.stopPropagation(); viewProfile(p.user?._id); }}
                      className="flex items-center gap-2 cursor-pointer hover:opacity-85 text-left focus:outline-none"
                    >
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary/20 to-blue-500/25 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0">
                        {p.user?.profilePicture ? (
                          <img src={p.user.profilePicture} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-primary font-black text-[10px]">{p.user?.name?.charAt(0)?.toUpperCase()}</span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-foreground hover:text-primary transition-colors">
                        {p.user?.name?.split(' ')[0] || "—"}
                      </span>
                    </button>

                    <div className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wide text-foreground-muted bg-foreground/5 border border-border/40 px-2.5 py-1 rounded-md leading-none max-w-[120px] truncate">
                      <MapPin size={9} /> {p.location?.split(',')[0] || "Main Site"}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* DELETE DIALOG MODAL */}
      {projectToDelete && (
        <Modal
          open={!!projectToDelete}
          onClose={() => setProjectToDelete(null)}
          title="Delete Development Workspace"
          footer={(
            <>
              <Button variant="secondary" onClick={() => setProjectToDelete(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => handleDelete(projectToDelete._id)} disabled={deleting}>
                {deleting ? "Deleting..." : "Confirm Delete"}
              </Button>
            </>
          )}
        >
          <p className="text-xs text-foreground-muted leading-relaxed">
            Are you sure you want to permanently delete the project <span className="text-foreground font-black font-mono">"{projectToDelete.title}"</span>? All materials logs, gantt schedules, surveys, and legal verifications linked to this workspace will be deleted forever. This action is irreversible.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default Projects;
