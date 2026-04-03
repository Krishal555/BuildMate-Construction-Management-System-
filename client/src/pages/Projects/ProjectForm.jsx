import React, { useState, useEffect } from "react";
import {
  FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt, FaFileInvoiceDollar, FaRegEdit,
  FaPlus, FaCalendarAlt, FaLayerGroup, FaMoneyBillWave, FaTrash, FaEdit,
  FaChevronRight, FaClock, FaCheckCircle, FaExclamationCircle, FaShareAlt,
  FaCopy, FaUserTie, FaUserCog, FaUsers, FaMapMarkerAlt
} from "react-icons/fa";
import ErrorNotification from "../../components/ui/notification/ErrorNotification.jsx";
import SuccessNotification from "../../components/ui/notification/SuccessNotification.jsx";
import { useParams, useNavigate } from "react-router-dom";
import { createProject, updateProject, getUsers, inviteStakeholder, getProjectById } from "../../services/dashboardService.js";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix Leaflet marker icons issue in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const ProjectForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    budget: "",
    status: "Planned",
    startDate: "",
    endDate: "",
    location: "",
    latitude: "",
    longitude: "",
    client: "",
    projectManager: "",
    engineers: [],
  });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState({ message: "", type: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleLocationChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, location: val });

    if (val.length < 3) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    clearTimeout(window.locationTimeout);
    window.locationTimeout = setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(val)}`);
        const data = await response.json();
        if (data && data.length > 0) {
          setSuggestions(data);
        } else {
          setSuggestions([{ display_name: "No location results found", isNotFound: true }]);
        }
      } catch (err) {
        console.error("Geocoding error", err);
        setSuggestions([{ display_name: "Search failed. Try another address", isNotFound: true }]);
      } finally {
        setIsSearching(false);
      }
    }, 600);
  };

  const handleSuggestionClick = (sugg) => {
    if (sugg.isNotFound) {
      setSuggestions([]);
      return;
    }
    setFormData({
      ...formData,
      location: sugg.display_name,
      latitude: parseFloat(sugg.lat),
      longitude: parseFloat(sugg.lon)
    });
    setSuggestions([]);
  };

  const MapUpdater = ({ lat, lng }) => {
    const map = useMap();
    useEffect(() => {
      if (lat && lng) {
        map.flyTo([lat, lng], 14, { animate: true, duration: 1.5 });
      }
    }, [lat, lng, map]);
    return null;
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setFormData(prev => ({ ...prev, latitude: e.latlng.lat, longitude: e.latlng.lng }));
      },
    });
    return formData.latitude && formData.longitude ? (
      <Marker position={[formData.latitude, formData.longitude]} />
    ) : null;
  };

  useEffect(() => {
    const initializeData = async () => {
      try {
        const token = localStorage.getItem("token");

        // Fetch users for assignment
        const usersRes = await getUsers(token);
        setUsers(Array.isArray(usersRes) ? usersRes : (usersRes.users || []));

        // Fetch project if ID exists
        if (id) {
          const projectRes = await getProjectById(token, id);
          if (projectRes) {
            setInitialData(projectRes);
            setFormData({
              title: projectRes.title || "",
              description: projectRes.description || "",
              budget: projectRes.budget || "",
              status: projectRes.status || "Planned",
              startDate: projectRes.startDate ? projectRes.startDate.split("T")[0] : "",
              endDate: projectRes.endDate ? projectRes.endDate.split("T")[0] : "",
              location: projectRes.location || "",
              latitude: projectRes.latitude || "",
              longitude: projectRes.longitude || "",
              client: projectRes.client?._id || projectRes.client || "",
              projectManager: projectRes.projectManager?._id || projectRes.projectManager || "",
              engineers: Array.isArray(projectRes.engineers) ? projectRes.engineers.map(e => e._id || e) : [],
            });
          }
        }
      } catch (err) {
        console.error("Initialization error:", err);
      }
    };
    initializeData();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Coordinate validation
    if (!formData.latitude || !formData.longitude) {
      setError("Invalid Site Coordination. Please search and select an address from the drop-down to pinpoint the project site.");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      let res;
      if (initialData?._id) {
        res = await updateProject(token, initialData._id, formData);
      } else {
        res = await createProject(token, formData);
      }

      if (res?.error) setError(res.error);
      else {
        // Auto-invite selected stakeholders by userId (system notification, no email required)
        const projectId = initialData?._id || res._id;
        if (projectId) {
          const invitePromises = [];
          if (formData.client) invitePromises.push(inviteStakeholder(token, projectId, null, "client", formData.client));
          if (formData.projectManager) invitePromises.push(inviteStakeholder(token, projectId, null, "project_manager", formData.projectManager));
          // Engineers are batch-invited via autoInviteStakeholder on backend during project update
          if (invitePromises.length > 0) {
            await Promise.allSettled(invitePromises);
          }
        }
        window.dispatchEvent(new Event("notificationUpdated"));
        navigate(`/dashboard/projects/${projectId}`);
      }
    } catch (err) {
      setError("Failed to save project. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleShareLink = async (role, email) => {
    if (!initialData?._id) {
      setError("Please save the project first before generating shareable links.");
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const mappedRole = role === "engineer" ? "engineer" : (role === "projectManager" ? "project_manager" : "client");
      const res = await inviteStakeholder(token, initialData._id, email || null, mappedRole);

      if (res.success && res.invitation?.link) {
        await navigator.clipboard.writeText(res.invitation.link);
        setNotification({ message: "Link copied to clipboard!", type: "success" });
      } else {
        setNotification({ message: "Failed to generate link.", type: "error" });
      }
    } catch (err) {
      setNotification({ message: "Error generating invitation link.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in max-w-7xl mx-auto py-4 px-4 sm:px-6">
      <div className="card w-full shadow-2xl border-border overflow-hidden flex flex-col bg-card rounded-3xl">

        {/* Header */}
        <div className="shrink-0 p-8 border-b border-border flex justify-between items-center bg-foreground/5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
              <FaHardHat size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold uppercase tracking-tight">{initialData ? "Edit Project" : "New Project"}</h2>
              <p className="text-foreground-muted text-sm font-medium">Enter project information below</p>
            </div>
          </div>
          <button onClick={() => navigate(-1)} className="p-3 text-foreground-muted hover:text-foreground hover:bg-foreground/5 rounded-xl transition-all"><FaTimes size={20} /></button>
        </div>

        {/* content */}
        <>
          <form onSubmit={handleSubmit} id="project-form" className="flex-1 overflow-y-auto p-10 space-y-12">
            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 text-sm font-bold animate-shake uppercase tracking-tighter font-mono">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <div className="space-y-10">
                <Section icon={<FaHandPointer />} title="Project Overview">
                  <div className="space-y-6">
                    <Input label="Project Title" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Skyline Residency" required />
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Current Status</label>
                      <select name="status" value={formData.status} onChange={handleChange} className="w-full px-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all uppercase font-bold text-xs cursor-pointer appearance-none">
                        <option value="Planned" className="bg-card">Planned</option>
                        <option value="In Progress" className="bg-card">In Progress</option>
                        <option value="Completed" className="bg-card">Completed</option>
                        <option value="On Hold" className="bg-card">On Hold</option>
                      </select>
                    </div>
                    <Textarea label="Project Description" name="description" value={formData.description} onChange={handleChange} placeholder="Detailed project summary..." rows={4} />
                  </div>
                </Section>

                <Section icon={<FaMapMarkedAlt />} title="Location">
                  <div className="space-y-4 relative">
                    <Input label="Site Address" name="location" value={formData.location} onChange={handleLocationChange} placeholder="Site GPS / Address" required autoComplete="off" />

                    {/* Suggestions Dropdown */}
                    {suggestions.length > 0 && (
                      <div className="absolute top-[76px] left-0 right-0 max-h-64 overflow-y-auto bg-card border border-border rounded-xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] z-[5000]">
                        <div className="p-2">
                          {suggestions.map((sugg, idx) => (
                            <div
                              key={idx}
                              onClick={() => handleSuggestionClick(sugg)}
                              className={`px-4 py-3 hover:bg-primary/20 rounded-lg cursor-pointer transition-all flex items-start gap-4 group ${sugg.isNotFound ? 'cursor-default grayscale opacity-60' : ''}`}
                            >
                              <div className="mt-0.5 min-w-[24px] h-6 rounded-full bg-foreground/5 flex items-center justify-center text-foreground-muted group-hover:text-primary group-hover:bg-primary/10 transition-colors shadow-inner">
                                {sugg.isNotFound ? <FaExclamationCircle size={10} className="text-rose-500" /> : <FaMapMarkerAlt size={10} />}
                              </div>
                              <p className={`text-xs font-semibold leading-relaxed line-clamp-2 ${sugg.isNotFound ? 'text-rose-500/80 italic' : 'text-foreground-muted group-hover:text-foreground'}`}>
                                {sugg.display_name}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {isSearching && (
                      <div className="absolute top-[76px] left-0 right-0 bg-card border border-border rounded-xl py-6 shadow-2xl z-[5000] flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-[3px] border-primary/30 border-t-primary rounded-full animate-spin"></div>
                        <p className="text-[10px] text-primary font-black tracking-widest uppercase animate-pulse">Scanning Location...</p>
                      </div>
                    )}

                    <div className="h-[300px] w-full rounded-2xl overflow-hidden border border-border shadow-inner z-0 relative mt-6 group">
                      <div className="absolute inset-0 border-2 border-transparent group-focus-within:border-primary/30 pointer-events-none transition-colors z-10 rounded-2xl"></div>
                      <MapContainer
                        center={formData.latitude && formData.longitude ? [formData.latitude, formData.longitude] : [27.7172, 85.3240]} // Kathmandu default
                        zoom={13}
                        style={{ height: '100%', width: '100%', zIndex: 1 }}
                      >
                        <TileLayer
                          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                          attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                        />
                        <LocationMarker />
                        {formData.latitude && formData.longitude && (
                          <MapUpdater lat={formData.latitude} lng={formData.longitude} />
                        )}
                      </MapContainer>
                    </div>

                    {(formData.latitude && formData.longitude) ? (
                      <p className="text-[10px] text-emerald-500 font-mono tracking-widest uppercase mt-2">
                        Pinned: {Number(formData.latitude).toFixed(4)}, {Number(formData.longitude).toFixed(4)}
                      </p>
                    ) : null}
                  </div>
                </Section>
              </div>

              <div className="space-y-10">
                <Section icon={<FaFileInvoiceDollar />} title="Budget">
                  <div className="space-y-6">
                    <Input label="Estimated Budget (NPR)" name="budget" type="number" value={formData.budget} onChange={handleChange} placeholder="Total allocation" required />
                    <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10">
                      <p className="text-[10px] font-bold text-primary/60 uppercase tracking-widest mb-1">Budget Allocation</p>
                      <p className="text-xl font-bold text-foreground tracking-tighter">
                        NPR {(parseFloat(formData.budget) || 0).toLocaleString()} <span className="text-xs text-primary ml-2 uppercase">Verified</span>
                      </p>
                    </div>
                  </div>
                </Section>

                <Section icon={<FaRegEdit />} title="Timeline">
                  <div className="grid grid-cols-2 gap-6">
                    <Input label="Kickoff Date" name="startDate" type="date" value={formData.startDate} onChange={handleChange} required />
                    <Input label="Completion Date" name="endDate" type="date" value={formData.endDate} onChange={handleChange} required />
                  </div>
                  {formData.startDate && formData.endDate && (new Date(formData.startDate) > new Date(formData.endDate)) && (
                    <p className="mt-3 text-[10px] font-bold text-rose-500 uppercase tracking-tighter">Timeline Conflict: End date is before Start date</p>
                  )}
                </Section>

                <Section icon={<FaUsers />} title="Assigned Engineers">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-40 overflow-y-auto p-4 bg-foreground/5 rounded-2xl border border-border font-mono">
                    {users.filter(u => u.role === 'engineer' || u.role === 'project_manager').map(user => (
                      <label key={user._id} className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={formData.engineers.includes(user._id)}
                          onChange={(e) => {
                            const val = user._id;
                            const newEng = e.target.checked
                              ? [...formData.engineers, val]
                              : formData.engineers.filter(id => id !== val);
                            setFormData({ ...formData, engineers: newEng });
                          }}
                          className="w-4 h-4 accent-primary"
                        />
                        <span className="text-[10px] font-bold text-foreground-muted group-hover:text-foreground uppercase tracking-tight">{user.name}</span>
                      </label>
                    ))}
                  </div>
                </Section>
              </div>
            </div>

            <div className="pt-12 pb-6 border-t border-border w-full">
              <Section icon={<FaUserTie />} title="Project Stakeholders">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 font-mono">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Assign Client</label>
                    <select name="client" value={formData.client} onChange={handleChange} className="w-full px-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all uppercase font-bold text-[10px] cursor-pointer appearance-none">
                      <option value="" className="bg-card font-mono text-xs">Select Client</option>
                      {users.filter(u => u.role === 'client').map(u => <option key={u._id} value={u._id} className="bg-card font-mono text-xs">{u.name}</option>)}
                    </select>
                    <p className="text-[9px] text-primary/50 font-bold uppercase tracking-widest ml-1">A gateway request will be sent automatically.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Project Manager</label>
                    <select name="projectManager" value={formData.projectManager} onChange={handleChange} className="w-full px-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary outline-none transition-all uppercase font-bold text-[10px] cursor-pointer appearance-none font-mono">
                      <option value="" className="bg-card font-mono text-xs">Select Project Manager</option>
                      {users.filter(u => u.role === 'project_manager' || u.role === 'admin').map(u => <option key={u._id} value={u._id} className="bg-card font-mono text-xs">{u.name}</option>)}
                    </select>
                    <p className="text-[9px] text-primary/50 font-bold uppercase tracking-widest ml-1">A gateway request will be sent automatically.</p>
                  </div>
                </div>
              </Section>
            </div>
          </form>

          {/* Footer */}
          <div className="shrink-0 p-8 bg-foreground/5 border-t border-border flex justify-end gap-4 shadow-inner">
            <button className="btn btn-secondary px-8 font-black text-[10px] uppercase tracking-widest transition-all hover:bg-foreground/5" type="button" onClick={() => navigate(-1)}>Discard</button>
            <button
              type="submit"
              form="project-form"
              onClick={handleSubmit}
              className="btn btn-primary px-10 font-black text-[10px] uppercase tracking-widest shadow-xl shadow-primary/20 transition-all hover:scale-105 active:scale-95"
              disabled={loading}
            >
              {loading ? "PROCESSING..." : (initialData ? "APPLY CHANGES" : "KICKOFF PROJECT")}
            </button>
          </div>
          {notification.message && (
            <div className="fixed bottom-8 right-8 z-[6000]">
              {notification.type === "error" ? (
                <ErrorNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
              ) : (
                <SuccessNotification message={notification.message} onClose={() => setNotification({ message: "", type: "" })} />
              )}
            </div>
          )}
        </>
      </div>
    </div>
  );
};

const Section = ({ icon, title, children }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-3 text-primary">
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-foreground-muted">{title}</span>
    </div>
    <div className="space-y-6">{children}</div>
  </div>
);

const Input = ({ label, ...props }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">{label}</label>
    <input
      className="w-full px-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-semibold text-sm placeholder:text-gray-700"
      {...props}
    />
  </div>
);

const Textarea = ({ label, ...props }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">{label}</label>
    <textarea
      className="w-full px-6 py-4 bg-foreground/5 border border-border rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-semibold text-sm placeholder:text-gray-700 resize-none"
      {...props}
    />
  </div>
);

export default ProjectForm;
