import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import { getBOQ, saveBOQ, approveBOQ } from "../../../services/lifecycleService.js";
import { FaPlus, FaTrash, FaCalculator, FaCheckCircle, FaLock } from "react-icons/fa";

const CATEGORIES = ["Civil", "Finishing", "Electrical", "Plumbing", "Labour", "Equipment", "Other"];
const UNITS = ["nos", "m³", "m²", "m", "kg", "bags", "sqft", "RFT", "litre", "set", "lot"];

const CATEGORY_COLORS = {
  Civil:       "text-blue-400 bg-blue-400/10 border-blue-400/20",
  Finishing:   "text-purple-400 bg-purple-400/10 border-purple-400/20",
  Electrical:  "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
  Plumbing:    "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
  Labour:      "text-orange-400 bg-orange-400/10 border-orange-400/20",
  Equipment:   "text-rose-400 bg-rose-400/10 border-rose-400/20",
  Other:       "text-foreground-muted bg-foreground/5 border-border",
};

const emptyItem = () => ({
  _tempId: Math.random().toString(36).slice(2),
  name: "",
  unit: "nos",
  quantity: "",
  rate: "",
  total: 0,
  category: "Civil",
  notes: "",
});

export default function BOQEstimator({ projectId, isAdmin, project }) {
  const { user } = useContext(AuthContext);
  const { verifyAction } = usePermissions();
  const token = localStorage.getItem("token");

  // Role resolution (Strict RBAC)
  const role = user?.role;
  const isCreatorOrManager = (project?.user?._id === user?._id || project?.user === user?._id || role === "project_manager") && role !== "admin";
  
  // Project Creator / Manager has full approve/reject authority
  const canApprove = isCreatorOrManager;
  
  // Creator, PM, Engineer, and Contractor can edit technical data
  const canEdit = isCreatorOrManager || role === "engineer" || role === "contractor";

  const [boq, setBoq] = useState(null);
  const [items, setItems] = useState([emptyItem()]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [approvingBOQ, setApprovingBOQ] = useState(false);
  const [boqNotes, setBoqNotes] = useState("");
  const [filterCat, setFilterCat] = useState("All");

  const fetchBOQ = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getBOQ(token, projectId);
      if (res.data?.length > 0) {
        const b = res.data[0];
        setBoq(b);
        setItems(b.items?.length ? b.items.map((i) => ({ ...i, _tempId: i._id || Math.random().toString(36).slice(2) })) : [emptyItem()]);
        setBoqNotes(b.notes || "");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => { fetchBOQ(); }, [fetchBOQ]);

  const calcTotal = (qty, rate) => {
    const q = parseFloat(qty) || 0;
    const r = parseFloat(rate) || 0;
    return parseFloat((q * r).toFixed(2));
  };

  const grandTotal = items.reduce((sum, i) => sum + (i.total || calcTotal(i.quantity, i.rate)), 0);
  const budget = project?.budget || boq?.estimatedBudget || 0;
  const variance = budget - grandTotal;

  const updateItem = (idx, field, val) => {
    setItems((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      if (field === "quantity" || field === "rate") {
        next[idx].total = calcTotal(
          field === "quantity" ? val : next[idx].quantity,
          field === "rate" ? val : next[idx].rate
        );
      }
      return next;
    });
  };

  const addItem = (category = "Civil") => {
    setItems((prev) => [...prev, { ...emptyItem(), category }]);
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!verifyAction("save", project)) return;
    try {
      setSaving(true);
      setError("");
      const payload = {
        ...(boq?._id ? { _id: boq._id } : {}),
        projectId,
        title: boq?.title || "Project BOQ",
        items: items.map(({ _tempId, ...rest }) => rest),
        notes: boqNotes,
      };
      const res = await saveBOQ(token, payload);
      setBoq(res.data);
      setSuccess("BOQ saved successfully.");
      setTimeout(() => setSuccess(""), 3000);
      await fetchBOQ();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    if (!verifyAction("approve", project)) return;
    if (!boq?._id) return;
    try {
      setApprovingBOQ(true);
      setError("");
      await approveBOQ(token, boq._id, "approved", boqNotes);
      setSuccess("BOQ approved and budget synced to project.");
      setTimeout(() => setSuccess(""), 4000);
      await fetchBOQ();
    } catch (e) {
      setError(e.message);
    } finally {
      setApprovingBOQ(false);
    }
  };

  const filteredItems = filterCat === "All" ? items : items.filter((i) => i.category === filterCat);
  const groupedTotals = CATEGORIES.map((cat) => ({
    cat,
    total: items.filter((i) => i.category === cat).reduce((s, i) => s + (i.total || 0), 0),
  })).filter((g) => g.total > 0);

  if (loading) return (
    <div className="flex justify-center items-center h-40">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-wider flex items-center gap-3">
            <FaCalculator className="text-primary" /> Bill of Quantities (BOQ)
          </h2>
          <p className="text-foreground-muted text-sm mt-1">
            Itemize all construction costs. Total = Qty × Rate, auto-computed.
          </p>
        </div>
        {boq && (
          <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border ${
            boq.status === "approved" ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/30" :
            boq.status === "finalized" ? "text-blue-400 bg-blue-400/10 border-blue-400/30" :
            "text-amber-400 bg-amber-400/10 border-amber-400/30"
          }`}>
            {boq.status === "approved" && <FaCheckCircle size={10}/>} {boq.status || "draft"}
          </span>
        )}
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm font-semibold">{error}</div>}
      {success && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl px-4 py-3 text-sm font-semibold">{success}</div>}

      {boq?.status === "approved" && !canApprove && (
        <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-4 py-3 rounded-xl text-sm font-semibold">
          <FaLock size={12} /> BOQ has been approved. Contact admin to make changes.
        </div>
      )}

      {/* Budget Summary Row (Cardless high-density) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-5 border border-border/60 rounded-2xl bg-card">
        {[
          { label: "Project Budget", value: budget, color: "text-blue-400" },
          { label: "BOQ Grand Total", value: grandTotal, color: "text-foreground" },
          { label: "Variance", value: variance, color: variance >= 0 ? "text-emerald-400" : "text-red-400" },
          { label: "Actual Cost", value: boq?.actualCost || 0, color: "text-amber-400" },
        ].map(({ label, value, color }, idx) => (
          <div key={label} className={`flex flex-col gap-1 ${idx > 0 ? "md:border-l md:border-border/60 md:pl-6" : ""}`}>
            <p className="text-[10px] font-black uppercase tracking-widest text-foreground-muted">{label}</p>
            <p className={`text-base font-black font-mono leading-none ${color}`}>
              NPR {value.toLocaleString(undefined, { minimumFractionDigits: 0 })}
            </p>
          </div>
        ))}
      </div>

      {/* Category filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {["All", ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border transition-all ${
              filterCat === cat
                ? "bg-primary text-white border-primary"
                : "border-border text-foreground-muted hover:border-primary/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* BOQ Table */}
      <div className="border border-border/60 rounded-2xl bg-card overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-foreground/5 border-b border-border text-[10px] font-black uppercase tracking-widest text-foreground-muted">
          <div className="col-span-3">Item Name</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-1">Unit</div>
          <div className="col-span-1">Qty</div>
          <div className="col-span-2">Rate (NPR)</div>
          <div className="col-span-2">Total (NPR)</div>
          <div className="col-span-1"></div>
        </div>

        <div className="divide-y divide-border">
          {(filterCat === "All" ? items : filteredItems).map((item, idx) => {
            const realIdx = filterCat === "All" ? idx : items.findIndex((i) => i._tempId === item._tempId);
            const isApproved = boq?.status === "approved";
            const disabled = !canEdit || isApproved;

            return (
              <div key={item._tempId} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center hover:bg-foreground/3">
                <div className="col-span-3">
                  <input
                    type="text"
                    disabled={disabled}
                    value={item.name}
                    onChange={(e) => updateItem(realIdx, "name", e.target.value)}
                    placeholder="Item name..."
                    className="w-full bg-transparent border-b border-border text-sm text-foreground placeholder:text-foreground-muted/40 py-1 focus:outline-none focus:border-primary disabled:opacity-50"
                  />
                </div>
                <div className="col-span-2">
                  <select
                    disabled={disabled}
                    value={item.category}
                    onChange={(e) => updateItem(realIdx, "category", e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none text-foreground disabled:opacity-50"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <select
                    disabled={disabled}
                    value={item.unit}
                    onChange={(e) => updateItem(realIdx, "unit", e.target.value)}
                    className="w-full bg-transparent text-xs text-foreground-muted focus:outline-none disabled:opacity-50"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <input
                    type="number"
                    disabled={disabled}
                    value={item.quantity}
                    onChange={(e) => updateItem(realIdx, "quantity", e.target.value)}
                    placeholder="0"
                    className="w-full bg-transparent border-b border-border text-sm text-foreground text-right py-1 focus:outline-none focus:border-primary disabled:opacity-50"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    disabled={disabled}
                    value={item.rate}
                    onChange={(e) => updateItem(realIdx, "rate", e.target.value)}
                    placeholder="0"
                    className="w-full bg-transparent border-b border-border text-sm text-foreground text-right py-1 focus:outline-none focus:border-primary disabled:opacity-50"
                  />
                </div>
                <div className="col-span-2 text-sm font-black text-primary text-right font-mono">
                  {(item.total || calcTotal(item.quantity, item.rate)).toLocaleString()}
                </div>
                <div className="col-span-1 flex justify-end">
                  {canEdit && !isApproved && (
                    <button
                      onClick={() => removeItem(realIdx)}
                      className="text-red-400 hover:text-red-300 transition-colors p-1"
                    >
                      <FaTrash size={11} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Grand total footer */}
        <div className="grid grid-cols-12 gap-2 px-4 py-4 bg-foreground/5 border-t border-border">
          <div className="col-span-9 text-[10px] font-black uppercase tracking-widest text-foreground-muted flex items-center">
            Grand Total
          </div>
          <div className="col-span-2 text-right font-black text-lg text-emerald-400 font-mono">
            NPR {grandTotal.toLocaleString()}
          </div>
          <div className="col-span-1" />
        </div>
      </div>

      {/* Category breakdown */}
      {groupedTotals.length > 0 && (
        <div className="card p-5 border-border rounded-2xl">
          <h3 className="text-xs font-black uppercase tracking-widest text-foreground-muted mb-3">Category Breakdown</h3>
          <div className="space-y-2">
            {groupedTotals.map(({ cat, total }) => (
              <div key={cat} className="flex items-center gap-3">
                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[cat]}`}>{cat}</span>
                <div className="flex-1 h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary/60 rounded-full"
                    style={{ width: `${grandTotal ? Math.round((total / grandTotal) * 100) : 0}%` }}
                  />
                </div>
                <span className="text-sm font-black text-foreground font-mono text-right">
                  NPR {total.toLocaleString()}
                </span>
                <span className="text-[10px] text-foreground-muted w-10 text-right">
                  {grandTotal ? Math.round((total / grandTotal) * 100) : 0}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add item + Save row */}
      {canEdit && boq?.status !== "approved" && (
        <div className="flex flex-wrap gap-3 items-center">
          <button
            onClick={() => addItem()}
            className="btn btn-secondary text-xs font-black px-4 py-2.5 uppercase tracking-widest flex items-center gap-2"
          >
            <FaPlus size={11} /> Add Item
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn btn-primary text-xs font-black px-6 py-2.5 uppercase tracking-widest"
          >
            {saving ? "Saving..." : "Save BOQ"}
          </button>
          {canApprove && boq && (
            <button
              onClick={handleApprove}
              disabled={approvingBOQ}
              className="font-black text-xs px-6 py-2.5 uppercase tracking-widest rounded-xl border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 transition-colors flex items-center gap-2"
            >
              <FaCheckCircle size={12} /> {approvingBOQ ? "Approving..." : "Approve BOQ"}
            </button>
          )}
        </div>
      )}

      {/* Notes */}
      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-foreground-muted block mb-1">BOQ Notes</label>
        <textarea
          disabled={!canEdit || boq?.status === "approved"}
          value={boqNotes}
          onChange={(e) => setBoqNotes(e.target.value)}
          rows={3}
          placeholder="Additional cost notes, exclusions, assumptions..."
          className="w-full bg-foreground/5 border border-border rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary resize-none disabled:opacity-50"
        />
      </div>
    </div>
  );
}
