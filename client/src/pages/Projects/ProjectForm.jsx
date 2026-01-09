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

  const [errors, setErrors] = useState({});
  const [costs, setCosts] = useState({ material: 0, labor: 0, equipment: 0, legal: 0, total: 0 });
  const [manualTotal, setManualTotal] = useState(false);

  const provinces = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];
  const projectTypes = ["Residential", "Commercial", "Renovation", "Infrastructure", "Industrial", "Institutional"];
  const statuses = ["Planned", "Ongoing", "Completed", "On Hold", "Cancelled"];
  const costKeyMap = { materialCost: "material", laborCost: "labor", equipmentCost: "equipment", legalFees: "legal" };

  // Prefill form if editing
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
      setManualTotal(false);
    }
  }, [initialData]);

  // Auto-calculate total costs unless manually overridden
  useEffect(() => {
    const material = parseFloat(form.materialCost) || 0;
    const labor = parseFloat(form.laborCost) || 0;
    const equipment = parseFloat(form.equipmentCost) || 0;
    const legal = parseFloat(form.legalFees) || 0;
    const total = material + labor + equipment + legal;
    setCosts({ material, labor, equipment, legal, total });
    if (!manualTotal) setForm(prev => ({ ...prev, totalCost: total.toString() }));
  }, [form.materialCost, form.laborCost, form.equipmentCost, form.legalFees, manualTotal]);

  const validateField = (field, value) => {
    const newErrors = { ...errors };
    if (field === "startDate" && form.endDate && value > form.endDate) newErrors[field] = "Start date cannot be after end date";
    else if (field === "endDate" && form.startDate && value < form.startDate) newErrors[field] = "End date cannot be before start date";
    else if (field === "totalArea" && parseFloat(value) <= 0) newErrors[field] = "Area must be greater than 0";
    else if (field.includes("Cost") && parseFloat(value) < 0) newErrors[field] = "Cost cannot be negative";
    else delete newErrors[field];
    setErrors(newErrors);
  };

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === "totalCost") setManualTotal(true);
    validateField(field, value);
  };

  const formatNepaliCurrency = (amount) =>
    new Intl.NumberFormat("ne-NP", { style: "currency", currency: "NPR", minimumFractionDigits: 0 }).format(amount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const requiredFields = ["title", "projectType", "clientName", "projectManager", "startDate", "endDate", "province", "district", "municipality", "location", "totalArea", "totalCost"];
    const newErrors = {};
    requiredFields.forEach(field => { if (!form[field]) newErrors[field] = "This field is required"; });
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    if (form.startDate > form.endDate) { setErrors({ startDate: "Start date cannot be after end date" }); return; }
    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-[1500] flex justify-center items-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-gradient-to-br from-gray-900 to-gray-950 text-gray-100 w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-800 max-h-[90vh] overflow-y-auto animate-slideUp relative">
        {/* Header */}
        <div className="sticky top-0 bg-gray-900/95 backdrop-blur-sm z-10 pb-4 border-b border-gray-800 px-6 pt-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">{initialData ? "Edit Project" : "Create New Project"}</h2>
            <p className="text-gray-400 text-sm mt-1">{initialData ? "Update project details" : "Fill in all required project information"}</p>
          </div>
          <button className="w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 flex items-center justify-center transition-all duration-200" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-4">
          {/* Project Information */}
          <Section title="Project Information">
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Project Name *" value={form.title} onChange={v => updateField("title", v)} error={errors.title} />
              <Select label="Project Type *" value={form.projectType} onChange={v => updateField("projectType", v)} options={projectTypes} error={errors.projectType} />
              <Input label="Client / Owner Name *" value={form.clientName} onChange={v => updateField("clientName", v)} error={errors.clientName} />
              <Input label="Project Manager *" value={form.projectManager} onChange={v => updateField("projectManager", v)} error={errors.projectManager} />
            </div>
            <div className="grid md:grid-cols-3 gap-4 mt-4">
              <Input type="date" label="Start Date *" value={form.startDate} onChange={v => updateField("startDate", v)} error={errors.startDate} />
              <Input type="date" label="End Date *" value={form.endDate} onChange={v => updateField("endDate", v)} error={errors.endDate} />
              <Select label="Status" value={form.status} onChange={v => updateField("status", v)} options={statuses} />
            </div>
          </Section>

          {/* Location Details */}
          <Section title="Location Details">
            <div className="grid md:grid-cols-2 gap-4">
              <Select label="Province *" value={form.province} onChange={v => updateField("province", v)} options={provinces} error={errors.province} />
              <Input label="District *" value={form.district} onChange={v => updateField("district", v)} error={errors.district} />
              <Input label="Municipality / Ward *" value={form.municipality} onChange={v => updateField("municipality", v)} error={errors.municipality} />
              <Input label="Exact Address *" value={form.location} onChange={v => updateField("location", v)} error={errors.location} />
            </div>
          </Section>

          {/* Budget & Costs */}
          <Section title="Budget & Costs">
            <div className="grid md:grid-cols-2 gap-4">
              <Input type="number" label="Total Area (sq.ft) *" value={form.totalArea} onChange={v => updateField("totalArea", v)} error={errors.totalArea} min="0" />
              <div>
                <label className="block text-sm font-medium text-gray-300">Calculated Total</label>
                <div className="text-2xl font-bold text-yellow-400">{formatNepaliCurrency(costs.total)}</div>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mt-4">
              {["materialCost", "laborCost", "equipmentCost", "legalFees"].map(field => (
                <Input key={field} type="number" label={field.replace(/([A-Z])/g, " $1")} value={form[field]} onChange={v => updateField(field, v)} error={errors[field]} min="0" />
              ))}
            </div>
            <div className="mt-4">
              <Input type="number" label="Final Total Cost (NPR) *" value={form.totalCost} onChange={v => updateField("totalCost", v)} error={errors.totalCost} min="0" />
            </div>
          </Section>

          {/* Description */}
          <Section title="Project Description">
            <Textarea value={form.description} onChange={v => updateField("description", v)} placeholder="Enter additional notes..." rows={4} />
          </Section>

          {/* Footer */}
          <div className="sticky bottom-0 bg-gray-900/95 backdrop-blur-sm pt-4 pb-4 -mx-6 px-6 border-t border-gray-800 mt-6 flex justify-end gap-3">
            <button type="button" disabled={isSubmitting} onClick={onClose} className="px-6 py-3 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 transition-all duration-200 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={isSubmitting || Object.keys(errors).length > 0} className="px-6 py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-orange-500 text-gray-900 font-semibold hover:from-yellow-600 hover:to-orange-600 transition-all duration-200">
              {isSubmitting ? "Processing..." : (initialData ? "Save Changes" : "Create Project")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Section = ({ title, children }) => (
  <section className="mb-6">
    <h3 className="text-lg font-semibold mb-4">{title}</h3>
    {children}
  </section>
);

const Input = ({ label, type = "text", value, onChange, error, min }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-300">{label}</label>
    <input type={type} value={value} onChange={e => onChange(e.target.value)} min={min} className={`w-full px-4 py-3 bg-gray-900/50 border ${error ? "border-red-500" : "border-gray-700"} rounded-xl focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 outline-none`} />
    {error && <p className="text-xs text-red-400 mt-0.5">{error}</p>}
  </div>
);

const Select = ({ label, value, onChange, options = [], error }) => (
  <div className="space-y-1">
    <label className="block text-sm font-medium text-gray-300">{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)} className={`w-full px-4 py-3 bg-gray-900/50 border ${error ? "border-red-500" : "border-gray-700"} rounded-xl focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 outline-none`}>
      <option value="">Select {label.toLowerCase()}</option>
      {options.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
    </select>
    {error && <p className="text-xs text-red-400 mt-0.5">{error}</p>}
  </div>
);

const Textarea = ({ value, onChange, rows = 3, placeholder }) => (
  <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} placeholder={placeholder} className="w-full px-4 py-3 bg-gray-900/50 border border-gray-700 rounded-xl focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/20 outline-none resize-y" />
);

export default ProjectForm;
