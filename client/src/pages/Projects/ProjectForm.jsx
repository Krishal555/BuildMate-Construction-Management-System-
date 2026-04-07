import React, { useState, useEffect } from "react";
import {
  FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt, FaFileInvoiceDollar, FaRegEdit,
  FaPlus, FaUsers, FaUserTie, FaUserCog, FaMapMarkerAlt, FaExclamationCircle,
} from "react-icons/fa";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { useParams, useNavigate } from "react-router-dom";
import {
  createProject, updateProject, getUsers,
  inviteStakeholder, getProjectById,
} from "../../services/dashboardService.js";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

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
  <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-foreground-muted mb-1.5">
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
  "w-full px-4 py-3 bg-foreground/5 border border-border rounded-xl text-sm font-medium text-foreground placeholder:text-foreground-muted/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all duration-150";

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
    <select className={`${inputCls} cursor-pointer appearance-none`} {...props}>
      {children}
    </select>
  </Field>
);

/* Section block with ruled header */
const Sec = ({ icon, label, children, className = "" }) => (
  <div className={`space-y-5 ${className}`}>
    <div className="flex items-center gap-3">
      <span className="text-primary text-sm">{icon}</span>
      <span className="text-[10px] font-black uppercase tracking-[0.25em] text-foreground-muted">{label}</span>
      <div className="flex-1 h-px bg-border" />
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
    title: "", description: "", budget: "", status: "Planned",
    startDate: "", endDate: "", location: "", latitude: "", longitude: "",
    client: "", projectManager: "", engineers: [],
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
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
      try {
        const token = localStorage.getItem("token");
        const uRes = await getUsers(token);
        setUsers(Array.isArray(uRes) ? uRes : (uRes.users || []));
        if (id) {
          const p = await getProjectById(token, id);
          if (p) {
            setInitialData(p);
            setFormData({
              title: p.title || "",
              description: p.description || "",
              budget: p.budget || "",
              status: p.status || "Planned",
              startDate: p.startDate ? p.startDate.split("T")[0] : "",
              endDate: p.endDate ? p.endDate.split("T")[0] : "",
              location: p.location || "",
              latitude: p.latitude || "",
              longitude: p.longitude || "",
              client: p.client?._id || p.client || "",
              projectManager: p.projectManager?._id || p.projectManager || "",
              engineers: Array.isArray(p.engineers) ? p.engineers.map((e) => e._id || e) : [],
            });
          }
        }
      } catch (e) { console.error(e); }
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
    setLoading(true); setError("");
    try {
      const token = localStorage.getItem("token");
      const res = initialData?._id
        ? await updateProject(token, initialData._id, formData)
        : await createProject(token, formData);
      if (res?.error) { setError(res.error); return; }
      const pid = initialData?._id || res._id;
      if (pid) {
        const inv = [];
        if (formData.client) inv.push(inviteStakeholder(token, pid, null, "client", formData.client));
        if (formData.projectManager) inv.push(inviteStakeholder(token, pid, null, "project_manager", formData.projectManager));
        if (inv.length) await Promise.allSettled(inv);
      }
      window.dispatchEvent(new Event("notificationUpdated"));
      navigate(`/dashboard/projects/${pid}`);
    } catch { setError("Failed to save project. Please check your inputs."); }
    finally { setLoading(false); }
  };

  const handleChange = (e) => setFormData((p) => ({ ...p, [e.target.name]: e.target.value }));

  const timelineConflict =
    formData.startDate && formData.endDate &&
    new Date(formData.startDate) > new Date(formData.endDate);

  return (
    <div className="max-w-6xl mx-auto py-4 px-4 sm:px-6 animate-in fade-in duration-300">
      {/* ── OUTER CARD ── */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xl">

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-border bg-foreground/[0.03]">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <FaHardHat size={18} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-foreground leading-none">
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
        <form onSubmit={handleSubmit} id="pf" className="p-8 space-y-10">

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
                <div className="grid grid-cols-2 gap-4">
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
                <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                  {users.filter((u) => u.role === "engineer" || u.role === "project_manager").length === 0 ? (
                    <p className="text-xs text-foreground-muted italic py-2">No engineers available.</p>
                  ) : (
                    users
                      .filter((u) => u.role === "engineer" || u.role === "project_manager")
                      .map((u) => {
                        const checked = formData.engineers.includes(u._id);
                        return (
                          <label
                            key={u._id}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${checked ? "bg-primary/10 border border-primary/20" : "hover:bg-foreground/5 border border-transparent"
                              }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...formData.engineers, u._id]
                                  : formData.engineers.filter((x) => x !== u._id);
                                setFormData((p) => ({ ...p, engineers: next }));
                              }}
                              className="w-4 h-4 accent-primary shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">{u.name}</p>
                              <p className="text-[10px] text-foreground-muted capitalize">{u.role.replace("_", " ")}</p>
                            </div>
                          </label>
                        );
                      })
                  )}
                </div>
              </Sec>

              <Sec icon={<FaUserTie />} label="Stakeholders">
                <div className="space-y-4">
                  <Sel
                    label="Client"
                    name="client"
                    value={formData.client}
                    onChange={handleChange}
                    hint="An invitation will be dispatched automatically."
                  >
                    <option value="">— Select Client —</option>
                    {users.filter((u) => u.role === "client").map((u) => (
                      <option key={u._id} value={u._id}>{u.name}</option>
                    ))}
                  </Sel>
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
        <div className="flex items-center justify-end gap-3 px-8 py-5 border-t border-border bg-foreground/[0.03]">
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
            onClick={handleSubmit}
            disabled={loading || timelineConflict}
            className="px-8 py-2.5 rounded-xl bg-primary text-foreground text-sm font-black uppercase tracking-wider shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          >
            {loading ? "Saving…" : initialData ? "Save Changes" : "Create Project"}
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