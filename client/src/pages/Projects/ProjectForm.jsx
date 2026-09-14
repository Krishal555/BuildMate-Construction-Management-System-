import React, { useState, useEffect, useContext, useRef } from "react";
import {
  FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt,
  FaFileInvoiceDollar, FaUserTie, FaMapMarkerAlt,
  FaExclamationCircle, FaCheck, FaUserCog, FaSearch, FaUsers,
} from "react-icons/fa";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import {
  getEngineers, getUsers, getContractors, getVerifiedContractorUsers, getProjectById,
} from "../../services/dashboardService.js";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Skeleton from "../../components/ui/Skeleton.jsx";

/* ─── Leaflet icon fix ─────────────────────────────────────────────────────── */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const DEFAULT_CENTER = [27.7172, 85.3240];

/* ─── Shared styles ────────────────────────────────────────────────────────── */
const inputCls =
  "w-full px-4 py-3 bg-card border border-border/60 rounded-xl text-sm font-medium text-foreground " +
  "placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary/50 " +
  "focus:ring-2 focus:ring-primary/20 transition-all shadow-sm";

/* ─── Atom components ──────────────────────────────────────────────────────── */
const FieldLabel = ({ children }) => (
  <label className="block text-[11px] font-semibold tracking-wider text-foreground-muted mb-1.5">
    {children}
  </label>
);
const Field = ({ label, hint, children }) => (
  <div className="space-y-1.5">
    {label && <FieldLabel>{label}</FieldLabel>}
    {children}
    {hint && <p className="text-[10px] text-primary/50 font-semibold mt-1">{hint}</p>}
  </div>
);
const Inp = ({ label, hint, ...props }) => (
  <Field label={label} hint={hint}><input className={inputCls} {...props} /></Field>
);
const Txt = ({ label, hint, ...props }) => (
  <Field label={label} hint={hint}><textarea className={`${inputCls} resize-none`} {...props} /></Field>
);
const Sel = ({ label, hint, children, ...props }) => (
  <Field label={label} hint={hint}>
    <select className="w-full px-4 py-3 bg-card border border-border/60 rounded-xl text-sm font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" {...props}>
      {children}
    </select>
  </Field>
);
const Sec = ({ icon, label, children, className = "" }) => (
  <div className={`space-y-5 ${className}`}>
    <div className="flex items-center gap-3">
      <span className="text-primary text-sm opacity-80">{icon}</span>
      <span className="text-[11px] font-bold uppercase tracking-widest text-foreground-muted">{label}</span>
      <div className="flex-1 h-px bg-border/60" />
    </div>
    {children}
  </div>
);
const InlineError = ({ message }) =>
  message ? (
    <div className="flex items-start gap-3 p-4 bg-rose-500/8 border border-rose-500/20 rounded-xl">
      <FaExclamationCircle className="text-rose-500 mt-0.5 shrink-0" size={14} />
      <p className="text-sm text-rose-400 font-medium">{message}</p>
    </div>
  ) : null;

/* ─── Map fly-to ────────────────────────────────────────────────────────────── */
const MapFlyTo = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.flyTo([lat, lng], 14, { animate: true, duration: 1.2 });
  }, [lat, lng, map]);
  return null;
};

/* ═══════════════════════════════════════════════════════════════════════════════
   STAKEHOLDER PICKER
   - searchable list of existing users / contractors
   - selected chips with remove button
═══════════════════════════════════════════════════════════════════════════════ */
const ACCENT = {
  violet: {
    bg: "bg-violet-500/8",
    border: "border-violet-500/30",
    hoverBorder: "hover:border-violet-500/20",
    avatar: "bg-violet-500/15 text-violet-500",
    badge: "bg-violet-500/10 text-violet-500 border-violet-500/20",
    check: "bg-violet-500 border-violet-500",
    dot: "bg-violet-500",
    chip: "bg-violet-500/10 text-violet-600 border-violet-500/20 hover:bg-violet-500/20",
    chipX: "text-violet-400 hover:text-violet-600",
    tag: "Engineer",
  },
  emerald: {
    bg: "bg-emerald-500/8",
    border: "border-emerald-500/30",
    hoverBorder: "hover:border-emerald-500/20",
    avatar: "bg-emerald-500/15 text-emerald-500",
    badge: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    check: "bg-emerald-500 border-emerald-500",
    dot: "bg-emerald-500",
    chip: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/20",
    chipX: "text-emerald-400 hover:text-emerald-600",
    tag: "Contractor",
  },
  blue: {
    bg: "bg-blue-500/8",
    border: "border-blue-500/30",
    hoverBorder: "hover:border-blue-500/20",
    avatar: "bg-blue-500/15 text-blue-500",
    badge: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    check: "bg-blue-500 border-blue-500",
    dot: "bg-blue-500",
    chip: "bg-blue-500/10 text-blue-700 border-blue-500/20 hover:bg-blue-500/20",
    chipX: "text-blue-400 hover:text-blue-600",
    tag: "Client",
  },
};

const StakeholderPicker = ({
  label,
  icon,
  pool,        // { _id, name, email?, type? }[]
  selectedIds, // string[]
  onToggle,    // (id: string) => void
  color = "blue",
  roleLabel,
}) => {
  const a = ACCENT[color];
  const [q, setQ] = useState("");

  const filtered = pool.filter((item) => {
    if (!q.trim()) return true;
    const term = q.toLowerCase();
    return (
      item.name?.toLowerCase().includes(term) ||
      item.email?.toLowerCase().includes(term) ||
      item.type?.toLowerCase().includes(term)
    );
  });

  const selectedItems = pool.filter((item) => selectedIds.includes(item._id));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`text-sm opacity-80 ${color === "violet" ? "text-violet-500" : color === "emerald" ? "text-emerald-500" : "text-blue-500"}`}>
            {icon}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-foreground-muted">{label}</span>
        </div>
        {selectedItems.length > 0 && (
          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${a.badge}`}>
            {selectedItems.length} added
          </span>
        )}
      </div>

      {/* Selected chips */}
      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedItems.map((item) => (
            <span
              key={item._id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${a.chip}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${a.dot}`} />
              {item.name}
              <button
                type="button"
                onClick={() => onToggle(item._id)}
                className={`ml-0.5 transition-colors ${a.chipX}`}
                aria-label={`Remove ${item.name}`}
              >
                <FaTimes size={9} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground-muted/40 pointer-events-none" size={11} />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${roleLabel?.toLowerCase() ?? "people"}…`}
          className="w-full pl-9 pr-8 py-2.5 bg-foreground/[0.03] border border-border/60 rounded-xl text-sm font-medium text-foreground placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted/40 hover:text-foreground-muted transition-colors"
          >
            <FaTimes size={10} />
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5 rounded-xl">
        {pool.length === 0 ? (
          <p className="text-xs text-foreground-muted italic py-4 text-center">
            No {roleLabel?.toLowerCase() ?? "people"} found in the system.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-foreground-muted italic py-4 text-center">
            No results for "{q}".
          </p>
        ) : (
          filtered.map((item) => {
            const checked = selectedIds.includes(item._id);
            const initials = item.name?.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() ?? "?";
            return (
              <button
                key={item._id}
                type="button"
                onClick={() => onToggle(item._id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-150 text-left
                  ${checked
                    ? `${a.bg} ${a.border}`
                    : `bg-foreground/[0.02] border-border ${a.hoverBorder} hover:bg-foreground/5`}`}
              >
                <div className={`relative w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${a.avatar}`}>
                  {initials}
                  {checked && (
                    <span className={`absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center shadow ${a.check.split(" ")[0]}`}>
                      <FaCheck size={7} className="text-white" />
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate leading-none mb-0.5">{item.name}</p>
                  {item.email && (
                    <p className="text-[10px] text-foreground-muted truncate">{item.email}</p>
                  )}
                </div>
                {item.type && (
                  <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${a.badge}`}>
                    {item.type}
                  </span>
                )}
                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${checked ? a.check : "border-border"}`}>
                  {checked && <FaCheck size={9} className="text-white" />}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════════════ */
const ProjectForm = () => {
  const { user } = useContext(AuthContext);
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialData, setInitialData] = useState(null);
  const [formData, setFormData] = useState({
    title: "", description: "", budget: "", status: "Planned", projectType: "",
    startDate: "", endDate: "", location: "", latitude: "", longitude: "",
    clients: [], engineers: [], assignedContractors: [],
  });
  const [engineers, setEngineers] = useState([]);
  const [clients, setClients] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const locDebounce = useRef(null);

  /* ── redirect clients ── */
  useEffect(() => {
    if (user?.role === "client") navigate("/dashboard/projects", { replace: true });
  }, [user, navigate]);

  /* ── init ── */
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const [engineersRes, allUsersRes, cMarketRes, cUserRes] = await Promise.all([
          getEngineers(token),
          getUsers(token),
          getContractors(token, true).catch(() => ({ data: [] })),
          getVerifiedContractorUsers(token).catch(() => ({ data: [] })),
        ]);

        const engineerList = Array.isArray(engineersRes) ? engineersRes : (engineersRes.users || engineersRes.data || []);
        setEngineers(engineerList);
        const clientList = Array.isArray(allUsersRes) ? allUsersRes : (allUsersRes.users || allUsersRes.data || []);
        setClients(clientList);

        const marketList = cMarketRes?.vendors || cMarketRes?.data || (Array.isArray(cMarketRes) ? cMarketRes : []);
        const contractorUserList = cUserRes?.users || cUserRes?.data || (Array.isArray(cUserRes) ? cUserRes : []);

        const marketMapped = marketList.map((c) => ({
          ...c, originalProfileId: c._id, _id: c.ownerId || c._id,
        }));
        const marketUserIds = new Set(marketMapped.map((c) => c._id));
        const normalizedUsers = contractorUserList
          .filter((u) => !marketUserIds.has(u._id))
          .map((u) => ({
            _id: u._id, name: u.name, email: u.email,
            type: "Registered", location: u.address || "Nepal",
            rating: 0, experienceYears: 0, onTimePercent: 100, verified: true,
          }));
        setContractors([...marketMapped, ...normalizedUsers]);

        if (id) {
          const res = await getProjectById(token, id);
          const p = res?.data || res;
          if (p) {
            setInitialData(p);
            setFormData({
              title: p.title || "",
              description: p.description || "",
              budget: p.budget || "",
              status: p.status || "Planned",
              projectType: p.projectType || "",
              startDate: p.startDate ? p.startDate.split("T")[0] : "",
              endDate: p.endDate ? p.endDate.split("T")[0] : "",
              location: p.location || "",
              latitude: p.latitude || "",
              longitude: p.longitude || "",
              engineers: Array.isArray(p.engineers) ? p.engineers.map((e) => e._id || e) : [],
              clients: Array.isArray(p.clients) ? p.clients.map((c) => c._id || c) : [],
              assignedContractors: Array.isArray(p.assignedContractors)
                ? p.assignedContractors.map((c) => c._id || c)
                : (p.assignedContractor ? [p.assignedContractor._id || p.assignedContractor] : []),
            });
          }
        }
      } catch (e) {
        console.error("ProjectForm init error:", e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [id]);

  /* ── helpers ── */
  const handleChange = (e) => setFormData((p) => ({ ...p, [e.target.name]: e.target.value }));

  const toggleItem = (key, itemId) =>
    setFormData((p) => ({
      ...p,
      [key]: p[key].includes(itemId) ? p[key].filter((x) => x !== itemId) : [...p[key], itemId],
    }));

  /* ── geocode ── */
  const handleLocationChange = (e) => {
    const val = e.target.value;
    setFormData((p) => ({ ...p, location: val }));
    if (val.length < 3) { setSuggestions([]); return; }
    setIsSearching(true);
    clearTimeout(locDebounce.current);
    locDebounce.current = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}`);
        const d = await r.json();
        setSuggestions(d?.length ? d : [{ display_name: "No results found", isNotFound: true }]);
      } catch {
        setSuggestions([{ display_name: "Search failed. Try again.", isNotFound: true }]);
      } finally {
        setIsSearching(false);
      }
    }, 600);
  };

  const handleSuggestionClick = (s) => {
    if (s.isNotFound) { setSuggestions([]); return; }
    setFormData((p) => ({ ...p, location: s.display_name, latitude: parseFloat(s.lat), longitude: parseFloat(s.lon) }));
    setSuggestions([]);
  };

  /* ── map marker ── */
  const LocationMarker = () => {
    useMapEvents({
      click(e) { setFormData((p) => ({ ...p, latitude: e.latlng.lat, longitude: e.latlng.lng })); },
    });
    return formData.latitude && formData.longitude
      ? <Marker position={[formData.latitude, formData.longitude]} />
      : null;
  };

  /* ── derived ── */
  const timelineConflict =
    formData.startDate && formData.endDate &&
    new Date(formData.startDate) > new Date(formData.endDate);

  const mapCenter = formData.latitude && formData.longitude
    ? [parseFloat(formData.latitude), parseFloat(formData.longitude)]
    : DEFAULT_CENTER;

  const engineerPool = engineers;
  const clientPool = clients;

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.title.trim()) { setFormError("Project title is required."); return; }
    if (!formData.budget || Number(formData.budget) <= 0) { setFormError("Please enter a valid budget."); return; }
    if (timelineConflict) { setFormError("End date cannot be before start date."); return; }
    if (!formData.latitude || !formData.longitude) { setFormError("Please pin the project site on the map."); return; }

    setIsSaving(true);
    try {
      const token = localStorage.getItem("token");
      const url = initialData?._id ? `${BASE_URL}/api/projects/${initialData._id}` : `${BASE_URL}/api/projects`;
      const method = initialData?._id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok || data?.error || data?.success === false) {
        setFormError(data?.error || data?.message || "Failed to save project.");
        return;
      }

      const pid = initialData?._id || data?.data?._id || data?._id;
      if (!pid) { setFormError("Project saved but redirect ID is missing."); return; }

      setToast({ message: `Project ${initialData ? "updated" : "created"} successfully!`, type: "success" });
      window.dispatchEvent(new Event("notificationUpdated"));
      setTimeout(() => navigate(`/dashboard/projects/${pid}`), 1500);
    } catch {
      setFormError("Failed to save project. Please check your network connection.");
    } finally {
      setIsSaving(false);
    }
  };

  /* ── loading skeleton ── */
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-4 px-4 sm:px-6">
        <div className="bg-card border border-border rounded-2xl p-8 space-y-10">
          <div className="flex items-center gap-4">
            <Skeleton className="w-12 h-12 rounded-xl" />
            <div className="space-y-2"><Skeleton className="w-48 h-6" /><Skeleton className="w-32 h-4" /></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-6">
                <Skeleton className="w-full h-12 rounded-xl" />
                <Skeleton className="w-full h-12 rounded-xl" />
                <Skeleton className="w-full h-32 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════ */
  return (
    <div className="max-w-6xl mx-auto py-4 px-4 sm:px-6 animate-fadeIn duration-300">
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xl">

        {/* ── Header ── */}
        <div className="px-6 sm:px-8 py-4 sm:py-6 border-b border-border bg-foreground/[0.03]">
          <div className="flex items-start justify-between gap-4">
            <PageHeader
              eyebrow="Project Setup"
              title={initialData ? "Edit Project" : "Create Project"}
              description={
                initialData
                  ? `Updating "${initialData.title}"`
                  : "Enter project details, assign team members, and pin the exact site location."
              }
              className="p-0 border-0 shadow-none bg-transparent"
            />
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mt-1 shrink-0">
              <FaTimes size={14} /> Close
            </Button>
          </div>
        </div>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} id="pf" noValidate className="p-6 sm:p-8 space-y-10">

          <InlineError message={formError} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

            {/* ══════════ LEFT — project info ══════════ */}
            <div className="space-y-8">

              {/* Overview */}
              <Sec icon={<FaHandPointer />} label="Project Overview">
                <div className="space-y-5">
                  <Inp
                    label="Project Title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Skyline Residency Phase II"
                    required
                    maxLength={120}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Sel label="Current Status" name="status" value={formData.status} onChange={handleChange}>
                      {["Planned", "In Progress", "Completed", "On Hold"].map((s) => (
                        <option key={s} value={s} className="bg-card">{s}</option>
                      ))}
                    </Sel>
                    <Sel label="Project Type" name="projectType" value={formData.projectType} onChange={handleChange}>
                      <option value="">— Select Type —</option>
                      {["Residential", "Commercial", "Industrial", "Infrastructure", "Renovation", "Other"].map((t) => (
                        <option key={t} value={t} className="bg-card">{t}</option>
                      ))}
                    </Sel>
                  </div>
                  <Txt
                    label="Project Description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Detailed project summary, scope, and objectives…"
                    rows={4}
                  />
                </div>
              </Sec>

              {/* Budget & Timeline */}
              <Sec icon={<FaFileInvoiceDollar />} label="Budget & Timeline">
                <div className="space-y-5">
                  <Inp
                    label="Estimated Budget (NPR)"
                    name="budget"
                    type="number"
                    min="0"
                    value={formData.budget}
                    onChange={handleChange}
                    placeholder="0"
                    required
                  />
                  {formData.budget && Number(formData.budget) > 0 && (
                    <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border border-primary/15 rounded-xl">
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary/60">Allocated Budget</span>
                      <span className="font-mono font-black text-primary text-sm">
                        NPR {(parseFloat(formData.budget) || 0).toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Inp label="Kickoff Date" name="startDate" type="date" value={formData.startDate} onChange={handleChange} required />
                    <Inp label="Completion Date" name="endDate" type="date" value={formData.endDate} onChange={handleChange} required />
                  </div>
                  {timelineConflict && (
                    <p className="text-xs text-rose-400 font-semibold flex items-center gap-1.5">
                      <FaExclamationCircle size={11} /> End date cannot be before start date.
                    </p>
                  )}
                </div>
              </Sec>

              {/* Site Location */}
              <Sec icon={<FaMapMarkedAlt />} label="Site Location">
                <div className="space-y-4">
                  <div className="relative">
                    <Field label="Site Address">
                      <input
                        className={inputCls}
                        name="location"
                        value={formData.location}
                        onChange={handleLocationChange}
                        placeholder="Search address or GPS coordinates…"
                        required
                        autoComplete="off"
                      />
                    </Field>
                    {(suggestions.length > 0 || isSearching) && (
                      <div className="absolute left-0 right-0 top-full mt-1 z-[5000] bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
                        {isSearching ? (
                          <div className="flex items-center gap-3 px-4 py-3">
                            <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin shrink-0" />
                            <span className="text-xs text-foreground-muted font-medium">Searching…</span>
                          </div>
                        ) : (
                          suggestions.map((s) => (
                            <button
                              key={s.place_id || s.display_name}
                              type="button"
                              onClick={() => handleSuggestionClick(s)}
                              disabled={s.isNotFound}
                              className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-foreground/5 transition-colors border-b border-border/50 last:border-0 ${s.isNotFound ? "opacity-50 cursor-default" : ""}`}
                            >
                              {s.isNotFound
                                ? <FaExclamationCircle className="text-rose-500 mt-0.5 shrink-0" size={12} />
                                : <FaMapMarkerAlt className="text-primary mt-0.5 shrink-0" size={12} />
                              }
                              <span className={`text-xs leading-relaxed line-clamp-2 ${s.isNotFound ? "text-rose-400 italic" : "text-foreground-muted"}`}>
                                {s.display_name}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  <div className="h-[260px] w-full rounded-xl overflow-hidden border border-border relative z-0">
                    <MapContainer center={mapCenter} zoom={13} style={{ height: "100%", width: "100%", zIndex: 1 }}>
                      <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution="&copy; CartoDB"
                      />
                      <LocationMarker />
                      {formData.latitude && formData.longitude && (
                        <MapFlyTo lat={parseFloat(formData.latitude)} lng={parseFloat(formData.longitude)} />
                      )}
                    </MapContainer>
                  </div>

                  {formData.latitude && formData.longitude ? (
                    <p className="font-mono text-[11px] text-emerald-500 tracking-wider">
                      ✓ Pinned — {Number(formData.latitude).toFixed(5)}, {Number(formData.longitude).toFixed(5)}
                    </p>
                  ) : (
                    <p className="text-[11px] text-foreground-muted/60 italic">
                      Click the map or select from search to pin a location.
                    </p>
                  )}
                </div>
              </Sec>

            </div>{/* /LEFT */}

            {/* ══════════ RIGHT — team & stakeholders ══════════ */}
            <div className="space-y-0">
              {/* Single outer card wrapping all three pickers */}
              <div className="bg-foreground/[0.015] border border-border/60 rounded-2xl overflow-hidden">

                {/* Card header */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-border/60 bg-foreground/[0.02]">
                  <FaUsers className="text-primary opacity-70" size={14} />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-foreground-muted">Team & Stakeholders</span>
                  {/* Total count badge */}
                  {(formData.engineers.length + formData.assignedContractors.length + formData.clients.length) > 0 && (
                    <span className="ml-auto text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                      {formData.engineers.length + formData.assignedContractors.length + formData.clients.length} total
                    </span>
                  )}
                </div>

                {/* Three pickers separated by dividers */}
                <div className="divide-y divide-border/50">

                  {/* Engineers */}
                  <div className="p-5">
                    <StakeholderPicker
                      label="Engineers"
                      icon={<FaUserCog />}
                      pool={engineerPool}
                      selectedIds={formData.engineers}
                      onToggle={(uid) => toggleItem("engineers", uid)}
                      color="violet"
                      roleLabel="Engineers"
                    />
                  </div>

                  {/* Contractors */}
                  <div className="p-5">
                    <StakeholderPicker
                      label="Contractors"
                      icon={<FaHardHat />}
                      pool={contractors}
                      selectedIds={formData.assignedContractors}
                      onToggle={(cid) => toggleItem("assignedContractors", cid)}
                      color="emerald"
                      roleLabel="Contractors"
                    />
                  </div>

                  {/* Clients */}
                  <div className="p-5">
                    <StakeholderPicker
                      label="Clients"
                      icon={<FaUserTie />}
                      pool={clientPool}
                      selectedIds={formData.clients}
                      onToggle={(uid) => toggleItem("clients", uid)}
                      color="blue"
                      roleLabel="Clients"
                    />
                  </div>

                </div>
              </div>
            </div>{/* /RIGHT */}

          </div>{/* /grid */}

        </form>

        {/* ── Footer ── */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 px-6 sm:px-8 py-4 sm:py-5 border-t border-border bg-foreground/[0.03]">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl border border-border text-sm font-bold text-foreground-muted hover:text-foreground hover:border-foreground/30 transition-colors"
          >
            Discard
          </button>
          <button
            type="submit"
            form="pf"
            disabled={isSaving || timelineConflict}
            className="w-full sm:w-auto px-8 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold shadow-md shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          >
            {isSaving ? "Saving…" : initialData ? "Save Changes" : "Create Project"}
          </button>
        </div>

      </div>

      {/* Toast */}
      {toast.message && (
        <div className="fixed bottom-8 right-8 z-[6000]">
          {toast.type === "error"
            ? <ErrorNotification message={toast.message} onClose={() => setToast({ message: "", type: "" })} />
            : <SuccessNotification message={toast.message} onClose={() => setToast({ message: "", type: "" })} />
          }
        </div>
      )}
    </div>
  );
};

export default ProjectForm;