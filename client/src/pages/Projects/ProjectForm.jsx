import React, { useState, useEffect } from "react";
import { FaTimes, FaHardHat, FaHandPointer, FaMapMarkedAlt, FaFileInvoiceDollar, FaRegEdit } from "react-icons/fa";
import { createProject, updateProject } from "../../services/dashboardService.js";

const ProjectForm = ({ initialData, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    budget: "",
    status: "Planned",
    startDate: "",
    endDate: "",
    location: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || "",
        description: initialData.description || "",
        budget: initialData.budget || "",
        status: initialData.status || "Planned",
        startDate: initialData.startDate ? initialData.startDate.split("T")[0] : "",
        endDate: initialData.endDate ? initialData.endDate.split("T")[0] : "",
        location: initialData.location || "",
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
      else onSuccess();
    } catch (err) {
      setError("Failed to save project. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-10 space-y-12">
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 text-sm font-bold animate-shake uppercase tracking-tighter">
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
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-8 bg-white/[0.02] border-t border-white/5 flex justify-end gap-4">
          <button className="btn btn-secondary px-8 font-bold" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary px-10 font-bold shadow-xl shadow-primary/20" onClick={handleSubmit} disabled={loading}>
            {loading ? "SAVING..." : (initialData ? "SAVE CHANGES" : "CREATE PROJECT")}
          </button>
        </div>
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
