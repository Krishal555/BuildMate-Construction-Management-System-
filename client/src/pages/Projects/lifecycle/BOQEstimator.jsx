import React, { useState, useEffect, useContext, useCallback } from "react";
import { AuthContext } from "../../../context/AuthContext.jsx";
import { usePermissions } from "../../../hooks/usePermissions.js";
import { getBOQ, saveBOQ, approveBOQ } from "../../../services/lifecycleService.js";
import {
  Plus,
  Trash2,
  Calculator,
  ShieldCheck,
  Lock,
  PieChart,
  HelpCircle,
  Filter,
  Sparkles,
  Info,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Clock
} from "lucide-react";
import Button from "../../../components/ui/Button.jsx";

const CATEGORIES = ["Civil", "Finishing", "Electrical", "Plumbing", "Labour", "Equipment", "Other"];
const UNITS = ["nos", "m³", "m²", "m", "kg", "bags", "sqft", "RFT", "litre", "set", "lot"];

const CATEGORY_COLORS = {
  Civil:       "text-blue-500 bg-blue-500/10 border-blue-500/20",
  Finishing:   "text-purple-500 bg-purple-500/10 border-purple-500/20",
  Electrical:  "text-amber-500 bg-amber-500/10 border-amber-500/20",
  Plumbing:    "text-cyan-500 bg-cyan-500/10 border-cyan-500/20",
  Labour:      "text-orange-500 bg-orange-500/10 border-orange-500/20",
  Equipment:   "text-rose-500 bg-rose-500/10 border-rose-500/20",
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
      setSuccess("BOQ ledgers saved successfully.");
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
      setSuccess("BOQ approved and budget synced to project ledger.");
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
    <div className="flex justify-center items-center h-48">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Header Panel */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex gap-4 items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Bill of Quantities & Valuation Ledger
            </h2>
            <p className="text-foreground-muted text-xs mt-1 max-w-xl leading-relaxed">
              Define detailed, itemized quantities and labor rates. Grand totals and budget variations sync directly with the platform's procurement workspace.
            </p>
          </div>
        </div>
        {boq && (
          <div className="bg-foreground/[0.02] border border-border px-4 py-3 rounded-xl flex items-center gap-3 self-start md:self-auto shrink-0 shadow-2xs">
            <span className="text-xs font-bold text-foreground-muted uppercase tracking-wider">BOQ Status</span>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
              boq.status === "approved" ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" :
              boq.status === "finalized" ? "text-blue-500 bg-blue-500/10 border-blue-500/20" :
              "text-amber-500 bg-amber-500/10 border-amber-500/20"
            }`}>
              {boq.status === "approved" ? (
                <ShieldCheck size={12} className="shrink-0" />
              ) : (
                <Clock size={12} className="shrink-0" />
              )}
              <span className="capitalize">{boq.status || "draft"}</span>
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 rounded-xl px-4 py-3 text-xs font-semibold">
          <ShieldCheck size={14} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {boq?.status === "approved" && !canApprove && (
        <div className="flex items-center gap-2 text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 rounded-xl text-xs font-semibold">
          <Lock size={14} className="shrink-0 animate-bounce" />
          <span>This Bill of Quantities has been locked and certified. Contact administrators to submit adjustments.</span>
        </div>
      )}

      {/* High-density metrics board */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5 border border-border rounded-2xl bg-card shadow-2xs">
        {[
          { label: "Target Project Budget", value: budget, icon: <DollarSign size={13} />, color: "text-foreground-muted" },
          { label: "BOQ Ledger Total", value: grandTotal, icon: <Calculator size={13} />, color: "text-primary" },
          { label: "Total Variance", value: variance, icon: variance >= 0 ? <TrendingDown size={13} /> : <TrendingUp size={13} />, color: variance >= 0 ? "text-emerald-500" : "text-rose-500" },
          { label: "Actual Site Expenses", value: boq?.actualCost || 0, icon: <DollarSign size={13} />, color: "text-amber-500" },
        ].map(({ label, value, icon, color }, idx) => (
          <div key={label} className={`flex flex-col gap-1.5 ${idx > 0 ? "md:border-l md:border-border md:pl-5" : ""}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted flex items-center gap-1.5">
              <span>{label}</span>
            </p>
            <p className={`text-sm md:text-base font-bold font-mono leading-none flex items-center gap-1.5 ${color}`}>
              {icon}
              <span>NPR {value.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Category filter tabs */}
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-[11px] font-bold text-foreground-muted uppercase tracking-wider flex items-center gap-1.5 mr-1 select-none">
          <Filter size={11} /> Filter Category:
        </span>
        {["All", ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`text-xs font-semibold px-3.5 py-1 rounded-full border transition-all active:scale-95 ${
              filterCat === cat
                ? "bg-primary text-white border-primary shadow-xs"
                : "border-border text-foreground-muted hover:border-border-strong hover:bg-foreground/5"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* BOQ Table Grid */}
      <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-xs">
        {/* Table header */}
        <div className="grid grid-cols-12 gap-3 px-5 py-3 bg-foreground/[0.01] border-b border-border text-xs font-bold text-foreground-muted">
          <div className="col-span-3">Item Specification</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-1">Unit</div>
          <div className="col-span-1 text-right">Quantity</div>
          <div className="col-span-2 text-right">Unit Rate (NPR)</div>
          <div className="col-span-2 text-right">Total (NPR)</div>
          <div className="col-span-1"></div>
        </div>

        <div className="divide-y divide-border">
          {(filterCat === "All" ? items : filteredItems).map((item, idx) => {
            const realIdx = filterCat === "All" ? idx : items.findIndex((i) => i._tempId === item._tempId);
            const isApproved = boq?.status === "approved";
            const disabled = !canEdit || isApproved;

            return (
              <div key={item._tempId} className="grid grid-cols-12 gap-3 px-5 py-2.5 items-center hover:bg-foreground/[0.01] group">
                <div className="col-span-3">
                  <input
                    type="text"
                    disabled={disabled}
                    value={item.name}
                    onChange={(e) => updateItem(realIdx, "name", e.target.value)}
                    placeholder="Enter item name..."
                    className="w-full bg-transparent border-b border-border text-xs font-semibold text-foreground placeholder:text-foreground-muted/40 py-1 focus:outline-none focus:border-primary disabled:opacity-50 transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <select
                    disabled={disabled}
                    value={item.category}
                    onChange={(e) => updateItem(realIdx, "category", e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold focus:outline-none text-foreground disabled:opacity-50 cursor-pointer"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <select
                    disabled={disabled}
                    value={item.unit}
                    onChange={(e) => updateItem(realIdx, "unit", e.target.value)}
                    className="w-full bg-transparent text-xs text-foreground-muted focus:outline-none disabled:opacity-50 cursor-pointer"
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
                    className="w-full bg-transparent border-b border-border text-xs text-foreground text-right py-1 focus:outline-none focus:border-primary disabled:opacity-50 font-medium"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    disabled={disabled}
                    value={item.rate}
                    onChange={(e) => updateItem(realIdx, "rate", e.target.value)}
                    placeholder="0"
                    className="w-full bg-transparent border-b border-border text-xs text-foreground text-right py-1 focus:outline-none focus:border-primary disabled:opacity-50 font-medium"
                  />
                </div>
                <div className="col-span-2 text-xs font-bold text-primary text-right font-mono">
                  {(item.total || calcTotal(item.quantity, item.rate)).toLocaleString(undefined, { minimumFractionDigits: 0 })}
                </div>
                <div className="col-span-1 flex justify-end">
                  {canEdit && !isApproved && (
                    <button
                      onClick={() => removeItem(realIdx)}
                      className="text-rose-500 hover:text-rose-600 transition-colors p-1.5 rounded-lg hover:bg-rose-500/10 shrink-0 cursor-pointer active:scale-90"
                      title="Remove item"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Grand total footer */}
        <div className="grid grid-cols-12 gap-3 px-5 py-4 bg-foreground/[0.01] border-t border-border items-center">
          <div className="col-span-9 text-xs font-bold text-foreground-muted uppercase tracking-wider">
            Valuation Grand Total
          </div>
          <div className="col-span-2 text-right font-bold text-sm md:text-base text-primary font-mono">
            NPR {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 0 })}
          </div>
          <div className="col-span-1" />
        </div>
      </div>

      {/* Category breakdown graphs */}
      {groupedTotals.length > 0 && (
        <div className="bg-card border border-border p-5 rounded-2xl space-y-4 shadow-2xs">
          <div className="flex items-center gap-2 pb-2.5 border-b border-border">
            <PieChart size={16} className="text-primary shrink-0" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Operational Budget Cost Allocations</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groupedTotals.map(({ cat, total }) => (
              <div key={cat} className="flex items-center gap-3 border border-border/60 p-3 rounded-xl bg-foreground/[0.01]">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${CATEGORY_COLORS[cat]}`}>{cat}</span>
                <div className="flex-1 h-2 bg-foreground/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary/75 rounded-full"
                    style={{ width: `${grandTotal ? Math.round((total / grandTotal) * 100) : 0}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-foreground font-mono text-right shrink-0">
                  NPR {total.toLocaleString()}
                </span>
                <span className="text-[10px] text-foreground-muted w-10 text-right shrink-0 font-bold">
                  {grandTotal ? Math.round((total / grandTotal) * 100) : 0}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add item + Save actions */}
      {canEdit && boq?.status !== "approved" && (
        <div className="flex flex-wrap gap-2.5 items-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => addItem()}
            className="px-4 py-2 text-xs font-bold rounded-xl active:scale-95 flex items-center gap-1.5"
          >
            <Plus size={13} className="shrink-0" />
            <span>Add Row</span>
          </Button>
          <Button
            variant="primary"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 text-xs font-bold rounded-xl active:scale-95 shadow-md shadow-primary/15"
          >
            {saving ? "Saving changes..." : "Save Quantities"}
          </Button>
          {canApprove && boq && (
            <Button
              variant="outline"
              disabled={approvingBOQ}
              onClick={handleApprove}
              className="px-5 py-2 text-xs font-bold rounded-xl active:scale-95 border-emerald-500/30 hover:border-emerald-500-strong hover:bg-emerald-500/10 text-emerald-600 flex items-center gap-1.5"
            >
              <ShieldCheck size={13} className="shrink-0" />
              <span>{approvingBOQ ? "Certifying BOQ..." : "Certify & Lock Ledger"}</span>
            </Button>
          )}
        </div>
      )}

      {/* Notes box */}
      <div className="space-y-1.5">
        <label className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted block">Notes & Assumptions</label>
        <textarea
          disabled={!canEdit || boq?.status === "approved"}
          value={boqNotes}
          onChange={(e) => setBoqNotes(e.target.value)}
          rows={3}
          placeholder="State any materials exclusions, exchange rate assumptions, or structural costing assumptions..."
          className="w-full bg-foreground/[0.03] border border-border rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:border-primary resize-none placeholder-foreground-muted/40 hover:bg-foreground/[0.05] transition-colors disabled:opacity-50"
        />
      </div>
    </div>
  );
}
