import React, { useState, useEffect } from "react";
import {
  FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt, FaFileInvoiceDollar, FaRegEdit,
  FaPlus, FaUsers, FaUserTie, FaUserCog, FaMapMarkerAlt, FaExclamationCircle, FaCheck,
} from "react-icons/fa";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { useParams, useNavigate } from "react-router-dom";
import {
  createProject, updateProject, getUsers,
  inviteStakeholder, getProjectById, getContractors,
  getVerifiedContractorUsers,
} from "../../services/dashboardService.js";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Skeleton from "../../components/ui/Skeleton.jsx";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ─────────────────────────────────────────
   TINY HELPERS
───────────────────────────────────────── */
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

const inputCls =
  "w-full px-4 py-3 bg-card border border-border/60 rounded-xl text-sm font-medium text-foreground placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm";

const Inp = ({ label, hint, ...props }) => (
  <Field label={label} hint={hint}>
    <input className={inputCls} {...props} />
  </Field>
);

const Txt = ({ label, hint, ...props }) => (
  <Field label={label} hint={hint}>
    <textarea className={`${inputCls} resize-none`} {...props} />
  </Field>
);

const Sel = ({ label, hint, children, ...props }) => (
  <Field label={label} hint={hint}>
    <select className="w-full px-4 py-3 bg-card border border-border/60 rounded-xl text-sm font-medium text-foreground focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" {...props}>
      {children}
    </select>
  </Field>
);

/* Section block with ruled header */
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

/* ─────────────────────────────────────────
   MAP HELPERS
───────────────────────────────────────── */
const MapUpdater = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.flyTo([lat, lng], 14, { animate: true, duration: 1.2 });
  }, [lat, lng, map]);
  return null;
};

/* ─────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────── */
const ProjectForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialData, setInitialData] = useState(null);
  const [formData, setFormData] = useState({
    title: "", description: "", budget: "", status: "Planned", projectType: "",
    startDate: "", endDate: "", location: "", latitude: "", longitude: "",
    clients: [], projectManager: "", engineers: [], assignedContractors: [],
  });
  const [users, setUsers] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [loading, setLoading] = useState(true); // Start with loading true
  const [isSaving, setIsSaving] = useState(false); // Separate state for submission
  const [error, setError] = useState("");
  const [notification, setNotif] = useState({ message: "", type: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  /* ── geocode search ── */
  const handleLocationChange = (e) => {
    const val = e.target.value;
    setFormData((p) => ({ ...p, location: val }));
    if (val.length < 3) { setSuggestions([]); return; }
    setIsSearching(true);
    clearTimeout(window._locT);
    window._locT = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}`);
        const d = await r.json();
        setSuggestions(d?.length ? d : [{ display_name: "No results found", isNotFound: true }]);
      } catch { setSuggestions([{ display_name: "Search failed", isNotFound: true }]); }
      finally { setIsSearching(false); }
    }, 600);
  };

  const handleSuggestionClick = (s) => {
    if (s.isNotFound) { setSuggestions([]); return; }
    setFormData((p) => ({ ...p, location: s.display_name, latitude: parseFloat(s.lat), longitude: parseFloat(s.lon) }));
    setSuggestions([]);
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setFormData((p) => ({ ...p, latitude: e.latlng.lat, longitude: e.latlng.lng }));
      },
    });
    return formData.latitude && formData.longitude
      ? <Marker position={[formData.latitude, formData.longitude]} />
      : null;
  };

  /* ── init ── */
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const uRes = await getUsers(token);
        setUsers(Array.isArray(uRes) ? uRes : (uRes.users || []));

        // Fetch from BOTH sources and merge:
        // 1. Verified marketplace Contractor documents
        // 2. Verified User accounts with role="contractor"
        const [cMarketRes, cUserRes] = await Promise.all([
          getContractors(token, true).catch(() => ({ data: [] })),
          getVerifiedContractorUsers(token).catch(() => ({ data: [] })),
        ]);

        // Extract the actual lists from responses
        const marketList = cMarketRes?.vendors || cMarketRes?.data || (Array.isArray(cMarketRes) ? cMarketRes : []);
        const userList = cUserRes?.users || cUserRes?.data || (Array.isArray(cUserRes) ? cUserRes : []);

        // 1. Marketplace entries mapped to their User ownerId for assignment
        const marketMapped = marketList.map(c => ({
          ...c,
          originalProfileId: c._id,
          _id: c.ownerId || c._id, // Use ownerId as the primary identifier for assignment
        }));

        // 2. Verified user accounts
        const normalizedUsers = userList.map(u => ({
          _id: u._id,
          name: u.name,
          email: u.email,
          type: 'Registered Contractor',
          location: u.address || 'Nepal',
          rating: 0,
          experienceYears: 0,
          onTimePercent: 100,
          verified: true,
          _isUserAccount: true,
        }));

        // Deduplicate: prefer marketplace entries; skip user entries whose _id (User ID) already exists
        const marketUserIds = new Set(marketMapped.map(c => c._id));
        const merged = [
          ...marketMapped,
          ...normalizedUsers.filter(u => !marketUserIds.has(u._id)),
        ];
        setContractors(merged);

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
              projectManager: p.projectManager?._id || p.projectManager || "",
              engineers: Array.isArray(p.engineers) ? p.engineers.map((e) => e._id || e) : [],
              clients: Array.isArray(p.clients) ? p.clients.map((c) => c._id || c) : [],
              assignedContractors: Array.isArray(p.assignedContractors) ? p.assignedContractors.map((c) => c._id || c) : (p.assignedContractor ? [p.assignedContractor._id || p.assignedContractor] : []),
            });
          }
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    init();
  }, [id]);

  /* ── submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.latitude || !formData.longitude) {
      setError("Please search and select a site address to pin the project location.");
      return;
    }
    setIsSaving(true); setError("");
    try {
      const token = localStorage.getItem("token");
      const res = initialData?._id
        ? await updateProject(token, initialData._id, formData)
        : await createProject(token, formData);

      if (res?.error || res?.success === false) {
        setError(res?.error || res?.message || "Failed to save project.");
        return;
      }

      const pid = initialData?._id || res?.data?._id || res?._id;

      if (!pid) {
        setError("Project saved, but redirect ID missing.");
        return;
      }

      setNotif({ message: `Project ${initialData ? "updated" : "created"} successfully!`, type: "success" });
      window.dispatchEvent(new Event("notificationUpdated"));
      setTimeout(() => navigate(`/dashboard/projects/${pid}`), 1500);

    } catch (err) {
      setError("Failed to save project. Please check your network or inputs.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e) => setFormData((p) => ({ ...p, [e.target.name]: e.target.value }));

  const timelineConflict =
    formData.startDate && formData.endDate &&
    new Date(formData.startDate) > new Date(formData.endDate);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-4 px-4 sm:px-6 space-y-8">
        <div className="bg-card border border-border rounded-2xl p-8 space-y-10">
          <div className="flex items-center gap-4">
            <Skeleton className="w-12 h-12 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="w-48 h-6" />
              <Skeleton className="w-32 h-4" />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-6">
              <Skeleton className="w-full h-12 rounded-xl" />
              <Skeleton className="w-full h-12 rounded-xl" />
              <Skeleton className="w-full h-32 rounded-xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="w-full h-12 rounded-xl" />
              <Skeleton className="w-full h-12 rounded-xl" />
              <Skeleton className="w-full h-32 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-4 px-4 sm:px-6 animate-in fade-in duration-300">
      {/* ── OUTER CARD ── */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xl">

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-4 sm:py-6 border-b border-border bg-foreground/[0.03]">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <FaHardHat size={18} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground leading-none">
                {initialData ? "Edit Project" : "New Project"}
              </h1>
              <p className="text-xs text-foreground-muted mt-0.5">
                {initialData ? `Editing: ${initialData.title}` : "Fill in project details below"}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <FaTimes size={16} />
          </button>
        </div>

        {/* ── FORM ── */}
        <form onSubmit={handleSubmit} id="pf" className="p-6 sm:p-8 space-y-10">

          {error && (
            <div className="flex items-start gap-3 p-4 bg-rose-500/8 border border-rose-500/20 rounded-xl">
              <FaExclamationCircle className="text-rose-500 mt-0.5 shrink-0" size={14} />
              <p className="text-sm text-rose-400 font-medium">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

            {/* ── LEFT COLUMN ── */}
            <div className="space-y-8">

              <Sec icon={<FaHandPointer />} label="Project Overview">
                <div className="space-y-5">
                  <Inp
                    label="Project Title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Skyline Residency Phase II"
                    required
                  />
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

              <Sec icon={<FaMapMarkedAlt />} label="Site Location">
                <div className="space-y-4 relative">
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

                  {/* Suggestions */}
                  {(suggestions.length > 0 || isSearching) && (
                    <div className="absolute left-0 right-0 top-[72px] z-[5000] bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
                      {isSearching ? (
                        <div className="flex items-center gap-3 px-4 py-3">
                          <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin shrink-0" />
                          <span className="text-xs text-foreground-muted font-medium">Searching…</span>
                        </div>
                      ) : (
                        suggestions.map((s, i) => (
                          <button
                            key={i}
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

                  {/* Map */}
                  <div className="h-[260px] w-full rounded-xl overflow-hidden border border-border relative z-0">
                    <MapContainer
                      center={formData.latitude && formData.longitude ? [formData.latitude, formData.longitude] : [27.7172, 85.3240]}
                      zoom={13}
                      style={{ height: "100%", width: "100%", zIndex: 1 }}
                    >
                      <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution='&copy; CartoDB'
                      />
                      <LocationMarker />
                      {formData.latitude && formData.longitude && (
                        <MapUpdater lat={formData.latitude} lng={formData.longitude} />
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
            </div>

            {/* ── RIGHT COLUMN ── */}
            <div className="space-y-8">

              <Sec icon={<FaFileInvoiceDollar />} label="Budget">
                <div className="space-y-4">
                  <Inp
                    label="Estimated Budget (NPR)"
                    name="budget"
                    type="number"
                    value={formData.budget}
                    onChange={handleChange}
                    placeholder="0"
                    required
                  />
                  {formData.budget && (
                    <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border border-primary/15 rounded-xl">
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary/60">Allocated Budget</span>
                      <span className="font-mono font-black text-primary text-sm">
                        NPR {(parseFloat(formData.budget) || 0).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </Sec>

              <Sec icon={<FaRegEdit />} label="Timeline">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Inp label="Kickoff Date" name="startDate" type="date" value={formData.startDate} onChange={handleChange} required />
                  <Inp label="Completion Date" name="endDate" type="date" value={formData.endDate} onChange={handleChange} required />
                </div>
                {timelineConflict && (
                  <p className="text-xs text-rose-400 font-semibold flex items-center gap-1.5 mt-1">
                    <FaExclamationCircle size={11} /> End date cannot be before start date.
                  </p>
                )}
              </Sec>

              <Sec icon={<FaUsers />} label="Assigned Engineers">
                {(() => {
                  const engineerList = users.filter(
                    (u) => u.role === "engineer"
                  );
                  const selectedEngineers = engineerList.filter((u) =>
                    formData.engineers.includes(u._id)
                  );
                  const toggleEngineer = (uid) => {
                    const next = formData.engineers.includes(uid)
                      ? formData.engineers.filter((x) => x !== uid)
                      : [...formData.engineers, uid];
                    setFormData((p) => ({ ...p, engineers: next }));
                  };

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] text-foreground-muted font-semibold">
                          {engineerList.length} available
                        </p>
                        {selectedEngineers.length > 0 && (
                          <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                            {selectedEngineers.length} selected
                          </span>
                        )}
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 rounded-xl">
                        {engineerList.length === 0 ? (
                          <p className="text-xs text-foreground-muted italic py-3 text-center">
                            No engineers available.
                          </p>
                        ) : (
                          engineerList.map((u) => {
                            const checked = formData.engineers.includes(u._id);
                            const initials = u.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
                            return (
                              <button
                                key={u._id}
                                type="button"
                                onClick={() => toggleEngineer(u._id)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-150 text-left ${checked ? "bg-primary/8 border-primary/30" : "bg-foreground/[0.02] border-border hover:border-primary/20 hover:bg-foreground/5"}`}
                              >
                                <div className={`relative w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 bg-primary/15 text-primary`}>
                                  {initials}
                                  {checked && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center shadow">
                                      <FaCheck size={8} className="text-white" />
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-foreground truncate leading-none mb-0.5">{u.name}</p>
                                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary">Engineer</span>
                                </div>
                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${checked ? "bg-primary border-primary" : "border-border"}`}>
                                  {checked && <FaCheck size={9} className="text-white" />}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()}
              </Sec>

              <Sec icon={<FaHardHat />} label="Assigned Contractors">
                {(() => {
                  const selectedContractors = contractors.filter((c) => formData.assignedContractors.includes(c._id));
                  const toggleContractor = (cid) => {
                    const next = formData.assignedContractors.includes(cid)
                      ? formData.assignedContractors.filter((x) => x !== cid)
                      : [...formData.assignedContractors, cid];
                    setFormData((p) => ({ ...p, assignedContractors: next }));
                  };

                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                         <p className="text-[10px] text-foreground-muted font-semibold">{contractors.length} verified available</p>
                         {selectedContractors.length > 0 && (
                           <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                             {selectedContractors.length} assigned
                           </span>
                         )}
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 rounded-xl">
                        {contractors.length === 0 ? (
                          <p className="text-xs text-foreground-muted italic py-3 text-center">No verified contractors available.</p>
                        ) : (
                          contractors.map((c) => {
                            const checked = formData.assignedContractors.includes(c._id);
                            return (
                              <button
                                key={c._id}
                                type="button"
                                onClick={() => toggleContractor(c._id)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-150 text-left ${checked ? "bg-emerald-500/8 border-emerald-500/30" : "bg-foreground/[0.02] border-border hover:border-emerald-500/20 hover:bg-foreground/5"}`}
                              >
                                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center text-[10px] font-black shrink-0 relative">
                                  {c.name.split(" ").map(n => n[0]).join("").toUpperCase()}
                                  {checked && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center shadow">
                                      <FaCheck size={8} className="text-white" />
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-foreground truncate leading-none mb-0.5">{c.name}</p>
                                  <p className="text-[10px] text-foreground-muted uppercase tracking-wider">{c.type || 'General'}</p>
                                </div>
                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${checked ? "bg-emerald-500 border-emerald-500" : "border-border"}`}>
                                  {checked && <FaCheck size={9} className="text-white" />}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {selectedContractors.length > 0 && (
                        <div className="space-y-2 pt-2">
                           <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted opacity-60">Verified Credentials</p>
                           <div className="grid grid-cols-1 gap-2">
                              {selectedContractors.map(sc => (
                                <div key={sc._id} className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex items-center justify-between">
                                   <div className="flex items-center gap-3">
                                      <span className="text-xs font-bold text-foreground">{sc.name}</span>
                                      <span className="text-[9px] font-black bg-emerald-500/20 text-emerald-600 px-1.5 py-0.5 rounded uppercase">Verified</span>
                                   </div>
                                   <div className="flex gap-4">
                                      <div className="text-right">
                                         <p className="text-[9px] font-black text-foreground-muted uppercase">Rating</p>
                                         <p className="text-xs font-black text-amber-500">★ {sc.rating || 5.0}</p>
                                      </div>
                                      <div className="text-right">
                                         <p className="text-[9px] font-black text-foreground-muted uppercase">Reliability</p>
                                         <p className="text-xs font-black text-emerald-500">{sc.onTimePercent || 100}%</p>
                                      </div>
                                   </div>
                                </div>
                              ))}
                           </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </Sec>


              <Sec icon={<FaUserTie />} label="Stakeholders">
                <div className="space-y-4">
                  {/* Multi-select Clients */}
                  {(() => {
                    const clientList = users.filter((u) => u.role === "client");
                    const selectedClients = clientList.filter((u) => formData.clients.includes(u._id));
                    const toggleClient = (uid) => {
                      const next = formData.clients.includes(uid)
                        ? formData.clients.filter((x) => x !== uid)
                        : [...formData.clients, uid];
                      setFormData((p) => ({ ...p, clients: next }));
                    };
                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <FieldLabel>Clients</FieldLabel>
                          {selectedClients.length > 0 && (
                            <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500 border border-blue-500/20">
                              {selectedClients.length} selected
                            </span>
                          )}
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 rounded-xl">
                          {clientList.length === 0 ? (
                            <p className="text-xs text-foreground-muted italic py-3 text-center">No clients available.</p>
                          ) : (
                            clientList.map((u) => {
                              const checked = formData.clients.includes(u._id);
                              const initials = u.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
                              return (
                                <button
                                  key={u._id}
                                  type="button"
                                  onClick={() => toggleClient(u._id)}
                                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all duration-150 text-left ${checked ? "bg-blue-500/8 border-blue-500/30" : "bg-foreground/[0.02] border-border hover:border-blue-500/20 hover:bg-foreground/5"}`}
                                >
                                  <div className={`relative w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black shrink-0 bg-blue-500/15 text-blue-500`}>
                                    {initials}
                                    {checked && (
                                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center shadow">
                                        <FaCheck size={8} className="text-white" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-foreground truncate leading-none mb-0.5">{u.name}</p>
                                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-500">Client</span>
                                  </div>
                                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${checked ? "bg-blue-500 border-blue-500" : "border-border"}`}>
                                    {checked && <FaCheck size={9} className="text-white" />}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                        <p className="text-[10px] text-primary/50 font-semibold">Invitations will be dispatched automatically.</p>
                      </div>
                    );
                  })()}

                  <Sel
                    label="Project Manager"
                    name="projectManager"
                    value={formData.projectManager}
                    onChange={handleChange}
                    hint="An invitation will be dispatched automatically."
                  >
                    <option value="">— Select Project Manager —</option>
                    {users.filter((u) => u.role === "project_manager" || u.role === "admin").map((u) => (
                      <option key={u._id} value={u._id}>{u.name}</option>
                    ))}
                  </Sel>
                </div>
              </Sec>

            </div>
          </div>
        </form>

        {/* ── FOOTER ── */}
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
      {notification.message && (
        <div className="fixed bottom-8 right-8 z-[6000]">
          {notification.type === "error"
            ? <ErrorNotification message={notification.message} onClose={() => setNotif({ message: "", type: "" })} />
            : <SuccessNotification message={notification.message} onClose={() => setNotif({ message: "", type: "" })} />
          }
        </div>
      )}
    </div>
  );
};

export default ProjectForm;