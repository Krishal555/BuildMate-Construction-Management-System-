import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaPlus, FaTrash, FaCalculator, FaFilePdf, FaUsers, FaTools, FaBoxOpen, FaLightbulb } from 'react-icons/fa';

const NEPAL_RATES = [
  { item: 'Cement (OPC)', unit: 'Bag', rate: 750 },
  { item: 'Cement (PPC)', unit: 'Bag', rate: 650 },
  { item: 'River Sand', unit: 'Cu.Ft.', rate: 85 },
  { item: 'Crushed Aggregate', unit: 'Cu.Ft.', rate: 95 },
  { item: 'TMT Steel Rebar', unit: 'Kg', rate: 110 },
  { item: 'First Class Bricks', unit: '1000 Units', rate: 16000 },
  { item: 'Second Class Bricks', unit: '1000 Units', rate: 14000 },
  { item: 'Binding Wire', unit: 'Kg', rate: 140 },
  { item: 'Wood Plywood (12mm)', unit: 'Sq.Ft.', rate: 90 }
];

const CostDashboard = () => {
  const { id: projectId } = useParams();
  const [costData, setCostData] = useState({
    materialCosts: [],
    labourAllocations: [],
    labourCostTotal: 0,
    equipmentCostTotal: 0,
    contingencyPercentage: 5,
    grandTotal: 0
  });

  const [availableLabourRates, setAvailableLabourRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle, saving, saved

  const fetchCostData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/costs`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const result = await res.json();

      if (result.success && result.data) {
        const data = result.data;
        if (!data.materialCosts) data.materialCosts = [];
        if (!data.labourAllocations) data.labourAllocations = [];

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
    setSaveStatus('saving');
    try {
      await fetch(`http://localhost:5000/api/projects/${projectId}/costs`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updatedData)
      });
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err) {
      console.error(err);
      setSaveStatus('idle');
    }
  };

  const recalculateTotals = (data) => {
    const materialSummary = data.materialCosts.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const labourSummary = data.labourAllocations.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const subtotal = materialSummary + labourSummary + Number(data.equipmentCostTotal);
    const contingencyAmount = subtotal * (Number(data.contingencyPercentage) / 100);
    const grandTotal = subtotal + contingencyAmount;
    const finalData = { ...data, labourCostTotal: labourSummary, grandTotal };
    setCostData(finalData);
    saveCostData(finalData);
  };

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

  const quickAddMaterial = (rateItem) => {
    const newRow = { item: `${rateItem.item} (${rateItem.unit})`, quantity: 1, unitPrice: rateItem.rate, total: rateItem.rate };
    recalculateTotals({ ...costData, materialCosts: [...costData.materialCosts, newRow] });
  };

  const removeMaterialRow = (index) => {
    const updated = [...costData.materialCosts];
    updated.splice(index, 1);
    recalculateTotals({ ...costData, materialCosts: updated });
  };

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
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-6 duration-700">
      <div className="flex justify-between items-end mb-8 border-b border-border pb-4">
        <div>
          <p className="text-primary font-bold tracking-widest text-xs uppercase mb-1 flex items-center gap-2">
            Financial Pre-Planning
            {saveStatus === 'saving' && <span className="flex items-center gap-1 text-blue-400 normal-case font-medium animate-pulse"><FaCalculator className="animate-spin text-[10px]" /> Syncing...</span>}
            {saveStatus === 'saved' && <span className="text-emerald-500 normal-case font-medium animate-fade-in">✓ Autosafe success</span>}
          </p>
          <h1 className="text-3xl font-black text-foreground">Project Cost Estimator (BOQ)</h1>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary">
            <FaCalculator /> Logic Refresh
          </button>
          <button className="btn btn-primary shadow-lg shadow-primary/20">
            <FaFilePdf /> Export BOQ PDF
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 space-y-6">
            {[1, 2, 3].map(i => <div key={i} className="h-48 bg-foreground/5 rounded-2xl"></div>)}
          </div>
          <div className="h-96 bg-foreground/5 rounded-2xl"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm animate-in fade-in slide-in-from-left-4 duration-700 delay-100 fill-mode-both">
              <div className="flex justify-between items-center mb-4 border-b border-border pb-2">
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><FaUsers className="text-amber-500" /> Labour Allocations</h2>
                <button onClick={addLabourRow} className="text-primary hover:bg-primary/10 bg-primary/5 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"><FaPlus /> Add Labour</button>
              </div>
              <div className="space-y-3">
                {costData.labourAllocations.map((item, index) => (
                  <div key={index} className="flex flex-col sm:flex-row p-4 gap-4 items-start sm:items-center bg-background border border-border rounded-xl group relative">
                    <div className="w-full sm:flex-1">
                      <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Category</label>
                      <select
                        className="w-full bg-foreground/5 border-none outline-none font-semibold text-foreground text-sm p-3 rounded-lg"
                        value={item.category}
                        onChange={e => handleLabourChange(index, 'category', e.target.value)}
                      >
                        {availableLabourRates.map(r => <option key={r._id} value={r.category}>{r.category} (NPR {r.ratePerDay}/d)</option>)}
                        <option value={item.category}>Custom</option>
                      </select>
                    </div>

                    <div className="flex gap-3 w-full sm:w-auto">
                      <div className="flex-1">
                        <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Workers</label>
                        <input type="number" placeholder="Qty" className="w-full sm:w-20 bg-foreground/5 border-none outline-none text-sm text-foreground p-3 rounded-lg" value={item.workers} onChange={e => handleLabourChange(index, 'workers', Number(e.target.value))} />
                      </div>
                      <div className="flex-1">
                        <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Days</label>
                        <input type="number" placeholder="Days" className="w-full sm:w-20 bg-foreground/5 border-none outline-none text-sm text-foreground p-3 rounded-lg" value={item.days} onChange={e => handleLabourChange(index, 'days', Number(e.target.value))} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto sm:border-l sm:border-border sm:pl-4">
                      <p className="text-sm font-black text-emerald-600">NPR {item.total?.toLocaleString()}</p>
                      <button onClick={() => removeLabourRow(index)} className="sm:opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 p-2 transition-all"><FaTrash /></button>
                    </div>
                  </div>
                ))}
                {costData.labourAllocations.length === 0 && <p className="text-center text-foreground-muted py-6">No labour assigned. Click "Add Labour".</p>}
              </div>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm animate-in fade-in slide-in-from-left-4 duration-700 delay-300 fill-mode-both">
              <div className="flex justify-between items-center mb-4 border-b border-border pb-2">
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2"><FaBoxOpen className="text-blue-500" /> Material Line Items</h2>
                <button onClick={addMaterialRow} className="text-primary hover:bg-primary/10 bg-primary/5 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"><FaPlus /> Add Material</button>
              </div>
              <div className="space-y-3">
                {costData.materialCosts.map((item, index) => (
                  <div key={index} className="flex flex-col sm:flex-row p-4 gap-4 items-start sm:items-center bg-background border border-border rounded-xl group relative">
                    <div className="w-full sm:flex-1">
                      <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Item Name</label>
                      <input type="text" placeholder="e.g. Bricks" className="w-full bg-foreground/5 border-none outline-none font-semibold text-foreground text-sm p-3 rounded-lg" value={item.item} onChange={e => handleMaterialChange(index, 'item', e.target.value)} />
                    </div>

                    <div className="flex gap-3 w-full sm:w-auto">
                      <div className="flex-1">
                        <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Quantity</label>
                        <input type="number" placeholder="Qty" className="w-full sm:w-20 bg-foreground/5 border-none outline-none text-sm text-foreground p-3 rounded-lg" value={item.quantity} onChange={e => handleMaterialChange(index, 'quantity', Number(e.target.value))} />
                      </div>
                      <div className="flex-1">
                        <label className="text-[8px] font-black uppercase text-foreground-muted mb-1 block sm:hidden">Rate</label>
                        <input type="number" placeholder="Rate" className="w-full sm:w-24 bg-foreground/5 border-none outline-none text-sm text-foreground p-3 rounded-lg" value={item.unitPrice} onChange={e => handleMaterialChange(index, 'unitPrice', Number(e.target.value))} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto sm:border-l sm:border-border sm:pl-4">
                      <p className="text-sm font-black text-emerald-600">NPR {item.total?.toLocaleString()}</p>
                      <button onClick={() => removeMaterialRow(index)} className="sm:opacity-0 group-hover:opacity-100 text-rose-400 hover:text-rose-600 p-2 transition-all"><FaTrash /></button>
                    </div>
                  </div>
                ))}
                {costData.materialCosts.length === 0 && <p className="text-center text-foreground-muted py-6">No materials added. Click "Add Material" to start.</p>}
              </div>
              <div className="mt-6 border-t border-border pt-4">
                <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-3 flex items-center gap-2">
                  <FaLightbulb className="text-amber-500" /> Nepal Market Estimates (District Rates)
                </p>
                <div className="flex flex-wrap gap-2">
                  {NEPAL_RATES.map((rate, i) => (
                    <button key={i} onClick={() => quickAddMaterial(rate)} className="px-3 py-1.5 rounded-lg bg-foreground/5 border border-border text-[10px] font-bold text-foreground-muted hover:text-primary hover:border-primary/40 transition-all">+ {rate.item}</button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-card border border-border p-6 rounded-2xl shadow-sm animate-in fade-in slide-in-from-left-4 duration-700 delay-500 fill-mode-both">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4 border-b border-border pb-2"><FaTools className="text-zinc-500" /> Equipment & Machinery</h2>
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-foreground">NPR</span>
                <input type="number" className="flex-1 border-b-2 border-border p-2 outline-none font-black text-2xl bg-transparent" value={costData.equipmentCostTotal} onChange={e => recalculateTotals({ ...costData, equipmentCostTotal: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-card border border-border text-foreground p-6 rounded-2xl shadow-2xl relative overflow-hidden sticky top-24 animate-in fade-in slide-in-from-right-4 duration-700 delay-700 fill-mode-both">
              <FaCalculator className="absolute top-0 right-0 text-9xl text-foreground/5 -translate-y-4 translate-x-4" />
              <h2 className="font-bold text-lg mb-6 flex items-center gap-2 relative z-10"><FaCalculator /> Estimation Summary</h2>
              <div className="mb-8 relative z-10">
                <div className="flex justify-between items-end mb-2">
                  <p className="text-[10px] font-black uppercase text-foreground-muted tracking-widest">Budget Utilization</p>
                  <p className="text-sm font-black text-primary">{(costData.grandTotal * 1.13 / 5000000 * 100).toFixed(1)}%</p>
                </div>
                <div className="w-full h-2 bg-foreground/10 rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-1000 ease-out" style={{ width: `${Math.min(100, (costData.grandTotal * 1.13 / 5000000 * 100))}%` }}></div>
                </div>
                <p className="text-[8px] text-foreground-muted mt-1 uppercase font-bold text-right">Target: NPR 5,000,000</p>
              </div>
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
                <div className="flex justify-between border-b border-border pb-2 pt-2">
                  <span className="text-foreground-muted font-bold">Subtotal</span>
                  <span className="font-bold">NPR {(costData.grandTotal / (1 + (costData.contingencyPercentage / 100))).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
                <div className="flex justify-between text-blue-400">
                  <span className="font-bold">VAT (13%)</span>
                  <span className="font-bold">NPR {(costData.grandTotal * 0.13).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
              <div className="mt-8 relative z-10 bg-foreground/5 p-4 rounded-xl border border-border/50 shadow-inner">
                <p className="text-xs text-foreground-muted uppercase tracking-widest mb-1 font-bold">Estimated Grand Total (Inc. VAT)</p>
                <p className="text-3xl font-black text-emerald-500">NPR {(costData.grandTotal * 1.13).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                <p className="text-[10px] text-foreground-muted mt-2 leading-tight">Calculated based on Nepal District Rates & 13% Government VAT.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CostDashboard;
