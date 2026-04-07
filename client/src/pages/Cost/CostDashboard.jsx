import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaPlus, FaTrash, FaCalculator, FaFilePdf, FaUsers, FaTools, FaBoxOpen } from 'react-icons/fa';

const CostDashboard = () => {
  const { id: projectId } = useParams();
  const [costData, setCostData] = useState({
    materialCosts: [],
    labourAllocations: [], // new: Array of { category, ratePerDay, workers, days, total }
    labourCostTotal: 0,
    equipmentCostTotal: 0,
    contingencyPercentage: 5,
    grandTotal: 0
  });

  const [availableLabourRates, setAvailableLabourRates] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCostData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch project costs
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/cost-estimate`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const result = await res.json();

      if (result.success && result.data) {
        // ensure arrays exist
        const data = result.data;
        if (!data.materialCosts) data.materialCosts = [];
        if (!data.labourAllocations) data.labourAllocations = [];

        // Fallback legacy total injection if allocations don't exist
        if (data.labourAllocations.length === 0 && data.labourCostTotal > 0) {
          data.labourAllocations.push({
            category: 'Legacy Manual Entry',
            ratePerDay: data.labourCostTotal,
            workers: 1,
            days: 1,
            total: data.labourCostTotal
          })
        }

        setCostData(data);
      }

      // Fetch admin labour rates
      const ratesRes = await fetch('http://localhost:5000/api/labour/rates', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const ratesData = await ratesRes.json();
      if (ratesData.success) {
        setAvailableLabourRates(ratesData.data);
      }

    } catch (err) { console.error("Error fetching cost data", err); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchCostData(); }, [fetchCostData]);

  const saveCostData = async (updatedData) => {
    try {
      await fetch(`http://localhost:5000/api/projects/${projectId}/cost-estimate`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updatedData)
      });
    } catch (err) { console.error(err); }
  };

  const recalculateTotals = (data) => {
    const materialSummary = data.materialCosts.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const labourSummary = data.labourAllocations.reduce((acc, curr) => acc + (curr.total || 0), 0);

    const subtotal = materialSummary + labourSummary + Number(data.equipmentCostTotal);
    const contingencyAmount = subtotal * (Number(data.contingencyPercentage) / 100);
    const grandTotal = subtotal + contingencyAmount;

    const finalData = { ...data, labourCostTotal: labourSummary, grandTotal };
    setCostData(finalData);
    saveCostData(finalData); // Auto-save on calc
  };

  // --- Material Handlers ---
  const handleMaterialChange = (index, field, value) => {
    const updatedMaterials = [...costData.materialCosts];
    updatedMaterials[index][field] = value;
    if (field === 'quantity' || field === 'unitPrice') {
      updatedMaterials[index].total = updatedMaterials[index].quantity * updatedMaterials[index].unitPrice;
    }
    recalculateTotals({ ...costData, materialCosts: updatedMaterials });
  };

  const addMaterialRow = () => {
    const newRow = { item: '', quantity: 1, unitPrice: 0, total: 0 };
    recalculateTotals({ ...costData, materialCosts: [...costData.materialCosts, newRow] });
  };

  const removeMaterialRow = (index) => {
    const updated = [...costData.materialCosts];
    updated.splice(index, 1);
    recalculateTotals({ ...costData, materialCosts: updated });
  };

  // --- Labour Handlers ---
  const handleLabourChange = (index, field, value) => {
    const updated = [...costData.labourAllocations];

    if (field === 'category') {
      updated[index].category = value;
      const matchedRate = availableLabourRates.find(r => r.category === value);
      if (matchedRate) {
        updated[index].ratePerDay = matchedRate.ratePerDay;
      }
    } else {
      updated[index][field] = value;
    }

    updated[index].total = updated[index].ratePerDay * updated[index].workers * updated[index].days;
    recalculateTotals({ ...costData, labourAllocations: updated });
  };

  const addLabourRow = () => {
    const defaultRate = availableLabourRates[0] || { category: 'Custom', ratePerDay: 0 };
    const newRow = { category: defaultRate.category, ratePerDay: defaultRate.ratePerDay, workers: 1, days: 1, total: defaultRate.ratePerDay };
    recalculateTotals({ ...costData, labourAllocations: [...costData.labourAllocations, newRow] });
  };

  const removeLabourRow = (index) => {
    const updated = [...costData.labourAllocations];
    updated.splice(index, 1);
    recalculateTotals({ ...costData, labourAllocations: updated });
  };


  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
      <div className="flex justify-between items-end mb-8 border-b border-border pb-4">
        <div>
          <p className="text-primary font-bold tracking-widest text-xs uppercase mb-1">Financial Pre-Planning</p>
          <h1 className="text-3xl font-black text-foreground">Project Cost Estimator (BOQ)</h1>
        </div>
        <button className="bg-primary hover:bg-primary/90 text-white font-bold py-2 px-4 rounded-xl flex items-center gap-2 shadow-lg transition-transform active:scale-95">
          <FaFilePdf /> Export BOQ PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Space */}
        <div className="lg:col-span-2 space-y-6">

          {/* Labour Costs Input (Dynamic from Admin) */}
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="flex justify-between items-center mb-4 border-b border-border pb-2">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><FaUsers className="text-amber-500" /> Labour Allocations</h2>
              <button onClick={addLabourRow} className="text-primary hover:bg-primary/10 bg-primary/5 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"><FaPlus /> Add Labour</button>
            </div>

            <div className="space-y-3">
              {costData.labourAllocations.map((item, index) => (
                <div key={index} className="flex flex-wrap gap-3 items-center bg-background border border-border p-3 rounded-xl">
                  <select
                    className="flex-1 bg-foreground/5 border-none outline-none font-semibold text-foreground text-sm p-2 rounded min-w-[120px]"
                    value={item.category}
                    onChange={e => handleLabourChange(index, 'category', e.target.value)}
                  >
                    {availableLabourRates.map(r => <option key={r._id} value={r.category}>{r.category} (NPR {r.ratePerDay}/d)</option>)}
                    <option value={item.category}>Custom</option>
                  </select>
                  <div className="w-px h-6 bg-border mx-1"></div>
                  <input type="number" placeholder="Workers" title="Number of Workers" className="w-20 bg-transparent border-none outline-none text-sm text-foreground bg-foreground/5 p-2 rounded" value={item.workers} onChange={e => handleLabourChange(index, 'workers', Number(e.target.value))} />
                  <span className="text-foreground-muted text-xs">wkrs</span>
                  <span className="text-foreground-muted text-xs">x</span>
                  <input type="number" placeholder="Days" title="Number of Days" className="w-20 bg-transparent border-none outline-none text-sm text-foreground bg-foreground/5 p-2 rounded" value={item.days} onChange={e => handleLabourChange(index, 'days', Number(e.target.value))} />
                  <span className="text-foreground-muted text-xs">days</span>
                  <div className="w-px h-6 bg-border mx-1"></div>
                  <span className="w-28 text-right font-bold text-emerald-600 block">NPR {item.total?.toLocaleString()}</span>
                  <button onClick={() => removeLabourRow(index)} className="text-rose-400 hover:text-rose-600 p-2"><FaTrash /></button>
                </div>
              ))}
              {costData.labourAllocations.length === 0 && <p className="text-center text-foreground-muted py-6">No labour assigned. Click "Add Labour".</p>}
            </div>
          </div>

          {/* Material Costs Input */}
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <div className="flex justify-between items-center mb-4 border-b border-border pb-2">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><FaBoxOpen className="text-blue-500" /> Material Line Items</h2>
              <button onClick={addMaterialRow} className="text-primary hover:bg-primary/10 bg-primary/5 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"><FaPlus /> Add Material</button>
            </div>

            <div className="space-y-3">
              {costData.materialCosts.map((item, index) => (
                <div key={index} className="flex gap-3 items-center bg-background border border-border p-3 rounded-xl">
                  <input type="text" placeholder="Item Name" className="flex-1 bg-transparent border-none outline-none font-semibold text-foreground text-sm" value={item.item} onChange={e => handleMaterialChange(index, 'item', e.target.value)} />
                  <div className="w-px h-6 bg-border mx-2"></div>
                  <input type="number" placeholder="Qty" className="w-20 bg-transparent border-none outline-none text-sm text-foreground bg-foreground/5 p-2 rounded" value={item.quantity} onChange={e => handleMaterialChange(index, 'quantity', Number(e.target.value))} />
                  <span className="text-foreground-muted text-xs">x</span>
                  <input type="number" placeholder="Rate" className="w-24 bg-transparent border-none outline-none text-sm text-foreground bg-foreground/5 p-2 rounded" value={item.unitPrice} onChange={e => handleMaterialChange(index, 'unitPrice', Number(e.target.value))} />
                  <div className="w-px h-6 bg-border mx-2"></div>
                  <span className="w-28 text-right font-bold text-emerald-600 block">NPR {item.total?.toLocaleString()}</span>
                  <button onClick={() => removeMaterialRow(index)} className="text-rose-400 hover:text-rose-600 p-2"><FaTrash /></button>
                </div>
              ))}
              {costData.materialCosts.length === 0 && <p className="text-center text-foreground-muted py-6">No materials added. Click "Add Material" to start.</p>}
            </div>
          </div>

          {/* Equipment Cost (Flat input for now) */}
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4 border-b border-border pb-2"><FaTools className="text-zinc-500" /> Equipment & Machinery</h2>
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-foreground">NPR</span>
              <input type="number" className="flex-1 border-b-2 border-border p-2 outline-none font-black text-2xl bg-transparent" value={costData.equipmentCostTotal} onChange={e => recalculateTotals({ ...costData, equipmentCostTotal: Number(e.target.value) })} />
            </div>
          </div>

        </div>

        {/* Summary Panel */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-border text-foreground p-6 rounded-2xl shadow-2xl relative overflow-hidden sticky top-24">
            <FaCalculator className="absolute top-0 right-0 text-9xl text-foreground/5 -translate-y-4 translate-x-4" />
            <h2 className="font-bold text-lg mb-6 flex items-center gap-2 relative z-10"><FaCalculator /> Estimation Summary</h2>

            <div className="space-y-4 relative z-10 text-sm">
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-foreground-muted">Total Materials</span>
                <span className="font-semibold">NPR {costData.materialCosts.reduce((a, b) => a + (b.total || 0), 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-foreground-muted">Total Labour</span>
                <span className="font-semibold">NPR {costData.labourAllocations.reduce((a, b) => a + (b.total || 0), 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span className="text-foreground-muted">Total Equipment</span>
                <span className="font-semibold">NPR {Number(costData.equipmentCostTotal).toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-2 pt-2">
                <span className="text-foreground-muted">Contingency Buffer</span>
                <div className="flex items-center gap-2">
                  <input type="number" className="w-16 bg-background border border-border rounded p-1 text-right outline-none font-bold text-foreground" value={costData.contingencyPercentage} onChange={e => recalculateTotals({ ...costData, contingencyPercentage: Number(e.target.value) })} />
                  <span className="text-foreground-muted font-bold">%</span>
                </div>
              </div>
            </div>

            <div className="mt-8 relative z-10 bg-foreground/5 p-4 rounded-xl border border-border/50 shadow-inner">
              <p className="text-xs text-foreground-muted uppercase tracking-widest mb-1 font-bold">Estimated Grand Total</p>
              <p className="text-3xl font-black text-emerald-500">NPR {costData.grandTotal?.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CostDashboard;
