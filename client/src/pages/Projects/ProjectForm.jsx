import React, { useState, useEffect } from "react";
import {
  FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt, FaFileInvoiceDollar, FaRegEdit,
  FaPlus, FaCalendarAlt, FaLayerGroup, FaMoneyBillWave, FaTrash, FaEdit,
  FaChevronRight, FaClock, FaCheckCircle, FaExclamationCircle, FaShareAlt,
  FaCopy, FaUserTie, FaUserCog, FaUsers, FaEnvelope
} from "react-icons/fa";
import { createProject, updateProject, getUsers, inviteStakeholder } from "../../services/dashboardService.js";

const ProjectForm = ({ initialData, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    budget: "",
    status: "Planned",
    startDate: "",
    endDate: "",
    location: "",
    client: "",
    projectManager: "",
    engineers: [],
  });
  const [invites, setInvites] = useState({ client: "", projectManager: "", engineer: "" });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [shareStatus, setShareStatus] = useState({ message: "", role: "" });

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await getUsers(token);
        setUsers(Array.isArray(res) ? res : (res.users || []));
      } catch (err) {
        console.error("Error fetching users for assignment:", err);
      }
    };
    fetchUsers();

    if (initialData) {
      setFormData({
        title: initialData.title || "",
        description: initialData.description || "",
        budget: initialData.budget || "",
        status: initialData.status || "Planned",
        startDate: initialData.startDate ? initialData.startDate.split("T")[0] : "",
        endDate: initialData.endDate ? initialData.endDate.split("T")[0] : "",
        location: initialData.location || "",
        client: initialData.client?._id || initialData.client || "",
        projectManager: initialData.projectManager?._id || initialData.projectManager || "",
        engineers: Array.isArray(initialData.engineers) ? initialData.engineers.map(e => e._id || e) : [],
      });
    }
  }, [initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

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
        // Handle invitations
        const projectId = initialData?._id || res._id;
        if (projectId) {
          const invitePromises = [];
          if (invites.client) invitePromises.push(inviteStakeholder(token, projectId, invites.client, "client"));
          if (invites.projectManager) invitePromises.push(inviteStakeholder(token, projectId, invites.projectManager, "project_manager"));
          if (invites.engineer) invitePromises.push(inviteStakeholder(token, projectId, invites.engineer, "engineer"));

          if (invitePromises.length > 0) {
            await Promise.all(invitePromises);
          }
        }
        setSuccess(true);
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
        setShareStatus({ message: "Link copied to clipboard!", role });
        setTimeout(() => setShareStatus({ message: "", role: "" }), 3000);
      } else {
        setError("Failed to generate link.");
      }
    } catch (err) {
      setError("Error generating invitation link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[5000] flex items-center justify-center p-4 animate-fade-in">
      <div className="card w-full max-w-5xl rounded-3xl shadow-2xl border-white/10 max-h-[92vh] overflow-hidden flex flex-col bg-neutral-900">

        {/* Header */}
        <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
              <FaHardHat size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold uppercase tracking-tight">{initialData ? "Edit Project" : "New Project"}</h2>
              <p className="text-foreground-muted text-sm font-medium">Enter project information below</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 text-foreground-muted hover:text-white hover:bg-white/10 rounded-xl transition-all"><FaTimes size={20} /></button>
        </div>

        {/* content */}
        {success ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center animate-fade-in-up">
            <div className="w-24 h-24 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-8 border border-emerald-500/20 shadow-xl shadow-emerald-500/10">
              <FaCheckCircle size={48} className="animate-bounce-short" />
            </div>
            <h2 className="text-4xl font-black mb-4 uppercase tracking-tighter italic">Workspace Prepared</h2>
            <p className="text-foreground-muted text-lg max-w-md mx-auto mb-10 font-medium leading-relaxed">
              Project details saved! <span className="text-white font-bold block mt-2 uppercase text-sm tracking-widest">Collaboration invitations have been sent.</span>
              <span className="text-primary italic block mt-1">Please wait for stakeholders to approve or reject.</span>
            </p>
            <button
              onClick={onSuccess}
              className="btn btn-primary px-12 py-5 text-lg font-black shadow-2xl shadow-primary/30 uppercase tracking-widest flex items-center gap-3"
            >
              Continue to Dashboard <FaChevronRight />
            </button>
          </div>
        ) : (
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
                        <select name="status" value={formData.status} onChange={handleChange} className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all uppercase font-bold text-xs cursor-pointer appearance-none">
                          <option value="Planned" className="bg-gray-900">Planned</option>
                          <option value="In Progress" className="bg-gray-900">In Progress</option>
                          <option value="Completed" className="bg-gray-900">Completed</option>
                          <option value="On Hold" className="bg-gray-900">On Hold</option>
                        </select>
                      </div>
                      <Textarea label="Project Description" name="description" value={formData.description} onChange={handleChange} placeholder="Detailed project summary..." rows={4} />
                    </div>
                  </Section>

                  <Section icon={<FaMapMarkedAlt />} title="Location">
                    <Input label="Site Address" name="location" value={formData.location} onChange={handleChange} placeholder="Site GPS / Address" required />
                  </Section>
                </div>

                <div className="space-y-10">
                  <Section icon={<FaFileInvoiceDollar />} title="Budget">
                    <div className="space-y-6">
                      <Input label="Estimated Budget (NPR)" name="budget" type="number" value={formData.budget} onChange={handleChange} placeholder="Total allocation" required />
                      <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10">
                        <p className="text-[10px] font-bold text-primary/60 uppercase tracking-widest mb-1">Budget Allocation</p>
                        <p className="text-xl font-bold text-white tracking-tighter">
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-40 overflow-y-auto p-4 bg-white/5 rounded-2xl border border-white/10 font-mono">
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
                          <span className="text-[10px] font-bold text-gray-400 group-hover:text-white uppercase tracking-tight">{user.name}</span>
                        </label>
                      ))}
                    </div>
                  </Section>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-8 border-t border-white/5">
                <Section icon={<FaUserTie />} title="Project Stakeholders">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 font-mono">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Assign Client</label>
                        <select name="client" value={formData.client} onChange={handleChange} className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all uppercase font-bold text-[10px] cursor-pointer appearance-none">
                          <option value="" className="bg-gray-900 font-mono text-xs">Select Global User</option>
                          {users.filter(u => u.role === 'client').map(u => <option key={u._id} value={u._id} className="bg-gray-900 font-mono text-xs">{u.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] font-black text-primary/40 uppercase tracking-[0.2em] ml-1">Or Invite by Email</label>
                        <div className="relative">
                          <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/20" />
                          <input
                            type="email"
                            placeholder="client@email.com"
                            value={invites.client}
                            onChange={(e) => setInvites({ ...invites, client: e.target.value })}
                            className="w-full pl-12 pr-6 py-3 bg-white/[0.02] border border-white/5 rounded-xl focus:border-primary outline-none text-[10px] font-semibold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">Project Manager</label>
                        <select name="projectManager" value={formData.projectManager} onChange={handleChange} className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary outline-none transition-all uppercase font-bold text-[10px] cursor-pointer appearance-none font-mono">
                          <option value="" className="bg-gray-900 font-mono text-xs">Internal Specialist</option>
                          {users.filter(u => u.role === 'project_manager' || u.role === 'admin').map(u => <option key={u._id} value={u._id} className="bg-gray-900 font-mono text-xs">{u.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[8px] font-black text-primary/40 uppercase tracking-[0.2em] ml-1 font-mono">Or Invite via Web</label>
                        <div className="relative">
                          <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/20" />
                          <input
                            type="email"
                            placeholder="manager@email.com"
                            value={invites.projectManager}
                            onChange={(e) => setInvites({ ...invites, projectManager: e.target.value })}
                            className="w-full pl-12 pr-6 py-3 bg-white/[0.02] border border-white/5 rounded-xl focus:border-primary outline-none text-[10px] font-semibold font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </Section>
              </div>
            </form>

            {/* Footer */}
            <div className="p-8 bg-white/[0.02] border-t border-white/5 flex justify-end gap-4 shadow-inner">
              <button className="btn btn-secondary px-8 font-black text-[10px] uppercase tracking-widest transition-all hover:bg-white/10" type="button" onClick={onClose}>Discard</button>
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
          </>
        )}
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
      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-semibold text-sm placeholder:text-gray-700"
      {...props}
    />
  </div>
);

const Textarea = ({ label, ...props }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest ml-1">{label}</label>
    <textarea
      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-semibold text-sm placeholder:text-gray-700 resize-none"
      {...props}
    />
  </div>
);

export default ProjectForm;
