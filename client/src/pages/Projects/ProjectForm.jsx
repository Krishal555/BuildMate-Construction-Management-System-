import React, { useState, useEffect } from "react";

const ProjectForm = ({ initialData = null, onSubmit, onClose, isSubmitting }) => {
  const [form, setForm] = useState({
    title: "",
    status: "Planned",
    startDate: "",
    endDate: "",
    projectType: "",
    clientName: "",
    projectManager: "",
    province: "",
    district: "",
    municipality: "",
    location: "",
    totalArea: "",
    materialCost: "",
    laborCost: "",
    equipmentCost: "",
    legalFees: "",
    totalCost: "",
    description: "",
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || "",
        status: initialData.status || "Planned",
        startDate: initialData.startDate?.substring(0, 10) || "",
        endDate: initialData.endDate?.substring(0, 10) || "",
        projectType: initialData.projectType || "",
        clientName: initialData.clientName || "",
        projectManager: initialData.projectManager || "",
        province: initialData.province || "",
        district: initialData.district || "",
        municipality: initialData.municipality || "",
        location: initialData.location || "",
        totalArea: initialData.totalArea || "",
        materialCost: initialData.materialCost || "",
        laborCost: initialData.laborCost || "",
        equipmentCost: initialData.equipmentCost || "",
        legalFees: initialData.legalFees || "",
        totalCost: initialData.totalCost || "",
        description: initialData.description || "",
      });
    }
  }, [initialData]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const requiredFields = [
      "title",
      "projectType",
      "clientName",
      "projectManager",
      "startDate",
      "endDate",
      "province",
      "district",
      "municipality",
      "location",
      "totalArea",
      "totalCost",
    ];

    for (let field of requiredFields) {
      if (!form[field]) {
        alert("Please fill out all required fields.");
        return;
      }
    }

    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-[1500] flex justify-center items-center bg-black/65 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#0f172a]/80 text-[#f1f5f9] w-full max-w-[700px] rounded-xl p-8 shadow-[0_12px_32px_rgba(0,0,0,0.45)] border border-white/10 backdrop-blur-lg max-h-screen overflow-y-auto animate-slideUp relative">
        {/* Close Button */}
        <button
          className="absolute top-4 right-4 text-xl text-gray-400 hover:text-white transition hover:scale-110"
          onClick={onClose}
        >
          ×
        </button>

        <h2 className="text-3xl font-bold text-center mb-7">
          {initialData ? "Edit Project" : "Create New Project"}
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Section Title */}
          <h3 className="text-lg font-semibold border-b border-white/20 pb-1">
            Project Information
          </h3>

          {/* Inputs */}
          <Input label="Project Name" value={form.title} onChange={(v) => updateField("title", v)} required />
          <Select
            label="Project Type"
            value={form.projectType}
            onChange={(v) => updateField("projectType", v)}
            options={["Residential", "Commercial", "Renovation", "Infrastructure"]}
            required
          />
          <Input label="Client / Owner Name" value={form.clientName} onChange={(v) => updateField("clientName", v)} required />
          <Input label="Project Manager / Engineer" value={form.projectManager} onChange={(v) => updateField("projectManager", v)} required />

          <div className="grid md:grid-cols-2 gap-4">
            <Input label="Start Date" type="date" value={form.startDate} onChange={(v) => updateField("startDate", v)} required />
            <Input label="End Date" type="date" value={form.endDate} onChange={(v) => updateField("endDate", v)} required />
          </div>

          <Select
            label="Status"
            value={form.status}
            onChange={(v) => updateField("status", v)}
            options={["Planned", "Ongoing", "Completed", "On Hold"]}
          />

          {/* Location Section */}
          <h3 className="text-lg font-semibold border-b border-white/20 pb-1 mt-3">
            Location Details
          </h3>

          <Select
            label="Province"
            value={form.province}
            onChange={(v) => updateField("province", v)}
            options={["Koshi","Madhesh","Bagmati","Gandaki","Lumbini","Karnali","Sudurpashchim"]}
            required
          />
          <Input label="District" value={form.district} onChange={(v) => updateField("district", v)} required />
          <Input label="Municipality / Ward No." value={form.municipality} onChange={(v) => updateField("municipality", v)} required />
          <Input label="Exact Site Address" value={form.location} onChange={(v) => updateField("location", v)} required />

          {/* Budget Section */}
          <h3 className="text-lg font-semibold border-b border-white/20 pb-1 mt-3">
            Budget Estimation
          </h3>

          <Input label="Total Built-up Area (sq.ft)" type="number" value={form.totalArea} onChange={(v) => updateField("totalArea", v)} required />
          {["materialCost","laborCost","equipmentCost","legalFees"].map((f) => (
            <Input
              key={f}
              label={f.replace(/([A-Z])/g, " $1")}
              type="number"
              value={form[f]}
              onChange={(v) => updateField(f, v)}
            />
          ))}
          <Input label="Estimated Total Cost (NPR)" type="number" value={form.totalCost} onChange={(v) => updateField("totalCost", v)} required />
          <Textarea label="Remarks" value={form.description} onChange={(v) => updateField("description", v)} />

          {/* Buttons */}
          <div className="flex justify-end gap-4 mt-4 flex-wrap">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-yellow-400 hover:bg-yellow-500 text-[#1e293b] py-3 px-6 rounded-xl font-semibold shadow-[0_4px_16px_rgba(250,204,21,0.25)] transition hover:-translate-y-1"
            >
              {initialData ? "Save Changes" : "Create"}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="bg-[#1f2937]/60 hover:bg-[#1f2937]/80 text-[#f1f5f9] py-3 px-6 rounded-xl border border-white/10 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* Input Components for consistent glass UI */
const Input = ({ label, type = "text", value, onChange, required = false }) => (
  <label className="flex flex-col gap-1 text-[#f1f5f9] text-sm font-medium">
    {label}:
    <input
      type={type}
      value={value}
      required={required}
      onChange={(e) => onChange(e.target.value)}
      className="bg-[#1e2937]/60 border border-white/10 rounded-xl px-4 py-3 focus:border-yellow-400 focus:shadow-[0_0_8px_rgba(245,158,11,0.45)] outline-none transition"
    />
  </label>
);

const Select = ({ label, value, onChange, options = [], required = false }) => (
  <label className="flex flex-col gap-1 text-[#f1f5f9] text-sm font-medium">
    {label}:
    <select
      value={value}
      required={required}
      onChange={(e) => onChange(e.target.value)}
      className="bg-[#1e2937]/60 border border-white/10 rounded-xl px-4 py-3 focus:border-yellow-400 focus:shadow-[0_0_8px_rgba(245,158,11,0.45)] outline-none transition"
    >
      <option value="">Select {label}</option>
      {options.map((opt, i) => (
        <option key={i} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </label>
);

const Textarea = ({ label, value, onChange }) => (
  <label className="flex flex-col gap-1 text-[#f1f5f9] text-sm font-medium">
    {label}:
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-[#1e2937]/60 border border-white/10 rounded-xl px-4 py-3 min-h-[120px] resize-y focus:border-yellow-400 focus:shadow-[0_0_8px_rgba(245,158,11,0.45)] outline-none transition"
    />
  </label>
);

export default ProjectForm;
