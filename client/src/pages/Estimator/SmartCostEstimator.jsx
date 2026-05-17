import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator, MapPin, Building2, Layers, Star, Target,
  Download, ArrowRight, CheckCircle2, Clock, Package,
  BarChart3, Bot, Zap, Info, AlertCircle, History, Users,
  Search, ExternalLink, Shield, Phone, Mail, Award, Trash2
} from 'lucide-react';
import {
  NEPAL_REGIONS, MATERIAL_QUALITY, BUILDING_USE,
  generateEstimate, formatNPR, BASE_RATES
} from '../../services/estimatorService.js';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid
} from 'recharts';
import axios from 'axios';
import BOQModal from './BOQModal.jsx';
import TimelineModal from './TimelineModal.jsx';

const STEPS = [
  { id: 'area',    label: 'Area',     icon: MapPin },
  { id: 'floors',  label: 'Floors',   icon: Layers },
  { id: 'region',  label: 'Location', icon: MapPin },
  { id: 'quality', label: 'Quality',  icon: Star },
  { id: 'use',     label: 'Use',      icon: Building2 },
];

const SmartCostEstimator = () => {
  const [activeTab, setActiveTab] = useState('estimator'); // 'estimator', 'saved'
  const [step, setStep] = useState(0);
  const [showBOQ, setShowBOQ] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [isEstimated, setIsEstimated] = useState(false);
  const [loadedEstimateId, setLoadedEstimateId] = useState(null);
  const [inputs, setInputs] = useState({
    landAreaSqFt: 1800,
    floors: 2,
    regionId: 'kathmandu_valley',
    materialQualityId: 'standard',
    buildingUseId: 'residential',
    coveredAreaPercent: 70,
  });

  const set = (k, v) => {
    setInputs(p => ({ ...p, [k]: v }));
    setIsEstimated(false); // Reset estimate when inputs change
  };

  const [dbRates, setDbRates] = useState(BASE_RATES);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savedEstimates, setSavedEstimates] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Fetch custom rates
  useEffect(() => {
    axios.get('/api/rates')
      .then(res => {
        const customRates = res.data.reduce((acc, r) => { acc[r.key] = r; return acc; }, {});
        setDbRates({ ...BASE_RATES, ...customRates });
      })
      .catch(err => console.error("Failed to fetch custom rates. Using defaults."));
  }, []);

  // Fetch saved estimates
  const fetchSaved = async () => {
    setLoadingSaved(true);
    try {
      const res = await axios.get('/api/estimates', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.data.success) setSavedEstimates(res.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSaved(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'saved') fetchSaved();
  }, [activeTab]);

  const estimate = useMemo(() =>
    isEstimated && inputs.landAreaSqFt >= 100 ? generateEstimate(inputs, dbRates) : null,
    [inputs, dbRates, isEstimated]
  );

  const saveEstimateData = async () => {
    if (!estimate || saving) return;
    setSaving(true);
    try {
      const payload = {
        title: `${inputs.floors}-Storey ${BUILDING_USE.find(b=>b.id===inputs.buildingUseId)?.name} (${NEPAL_REGIONS.find(r=>r.id===inputs.regionId)?.name})`,
        inputs,
        areas: estimate.areas,
        costs: estimate.costs,
        costPerSqFt: estimate.costPerSqFt,
        boqSnapshot: estimate.boq,
        timelineSnapshot: estimate.timeline
      };
      
      if (loadedEstimateId) {
        await axios.put(`/api/estimates/${loadedEstimateId}`, payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      } else {
        const res = await axios.post('/api/estimates', payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.data.success) {
          setLoadedEstimateId(res.data.data._id); // Set to loaded so subsequent saves update it
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const deleteEstimate = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this estimate?")) return;
    try {
      await axios.delete(`/api/estimates/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (loadedEstimateId === id) {
        setLoadedEstimateId(null);
        setIsEstimated(false);
      }
      fetchSaved();
    } catch (e) {
      console.error(e);
    }
  };

  const loadEstimate = (est) => {
    setInputs(est.inputs);
    setLoadedEstimateId(est._id);
    setIsEstimated(true);
    setStep(4);
    setActiveTab('estimator');
  };

  const pieData = estimate ? [
    { name: 'Structure',    value: estimate.costs.structure,   color: '#f97316' },
    { name: 'Finishing',    value: estimate.costs.finishing,   color: '#8b5cf6' },
    { name: 'Services',     value: estimate.costs.services,    color: '#06b6d4' },
    { name: 'Labour',       value: estimate.costs.labour,      color: '#10b981' },
    { name: 'Overhead',     value: estimate.costs.overhead,    color: '#f59e0b' },
    { name: 'Contingency',  value: estimate.costs.contingency, color: '#ef4444' },
  ] : [];

  /* ─── Wizard steps ─── */
  const renderStep = () => {
    switch (step) {
      case 0: return (
        <div className="space-y-4">
          <div>
            <label className="data-label block mb-1">Land Area (Sq. Ft.)</label>
            <input type="number" value={inputs.landAreaSqFt}
              onChange={e => set('landAreaSqFt', Number(e.target.value))}
              className="text-xl font-black w-full" min="100" />
            <p className="text-xs text-foreground-muted mt-1">1 Anna = 342 sq.ft &nbsp;|&nbsp; 1 Ropani = 5,476 sq.ft</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[800, 1500, 2500, 5000].map(v => (
              <button key={v} onClick={() => set('landAreaSqFt', v)}
                className={`py-2 rounded-xl text-xs font-bold border transition-all ${inputs.landAreaSqFt === v ? 'bg-primary/15 border-primary/50 text-primary' : 'bg-card border-border text-foreground-muted hover:border-primary/30'}`}>
                {v.toLocaleString()}
              </button>
            ))}
          </div>
          <div>
            <label className="data-label block mb-1">Ground Coverage — {inputs.coveredAreaPercent}%</label>
            <input type="range" min="40" max="90" value={inputs.coveredAreaPercent}
              onChange={e => set('coveredAreaPercent', Number(e.target.value))}
              className="w-full accent-primary" />
          </div>
        </div>
      );
      case 1: return (
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-2">
            {[1,2,3,4,5].map(f => (
              <button key={f} onClick={() => set('floors', f)}
                className={`py-4 rounded-xl font-black text-base border transition-all flex flex-col items-center gap-1 ${inputs.floors === f ? 'bg-primary/15 border-primary/50 text-primary' : 'bg-card border-border text-foreground-muted'}`}>
                {f}
                <span className="text-[9px] font-semibold">{f === 1 ? 'Ground' : `G+${f-1}`}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
            <Info size={15} className="text-blue-500 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-600 dark:text-blue-300">Nepal Seismic Code (NBC 105:2020) suggests G+2 for standard masonry; G+3+ requires engineered RCC.</p>
          </div>
        </div>
      );
      case 2: return (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {NEPAL_REGIONS.map(r => (
            <button key={r.id} onClick={() => set('regionId', r.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-left ${inputs.regionId === r.id ? 'bg-primary/10 border-primary/40 text-foreground' : 'bg-card border-border text-foreground-muted hover:border-primary/25'}`}>
              <div>
                <p className="text-sm font-semibold">{r.name}</p>
                <p className="text-xs text-foreground-muted">{r.label}</p>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${r.multiplier > 1 ? 'bg-red-500/15 text-red-500' : 'bg-green-500/15 text-green-500'}`}>
                {r.multiplier > 1 ? '+' : ''}{((r.multiplier - 1)*100).toFixed(0)}%
              </span>
            </button>
          ))}
        </div>
      );
      case 3: return (
        <div className="space-y-3">
          {MATERIAL_QUALITY.map(q => (
            <button key={q.id} onClick={() => set('materialQualityId', q.id)}
              className={`w-full px-4 py-3.5 rounded-xl border transition-all text-left ${inputs.materialQualityId === q.id ? 'bg-primary/10 border-primary/40' : 'bg-card border-border'}`}>
              <p className={`font-bold ${inputs.materialQualityId === q.id ? 'text-primary' : 'text-foreground'}`}>{q.name}</p>
              <p className="text-xs text-foreground-muted mt-0.5">{q.description}</p>
            </button>
          ))}
        </div>
      );
      case 4: return (
        <div className="space-y-3">
          {BUILDING_USE.map(b => (
            <button key={b.id} onClick={() => set('buildingUseId', b.id)}
              className={`w-full px-4 py-3.5 rounded-xl border transition-all text-left ${inputs.buildingUseId === b.id ? 'bg-primary/10 border-primary/40' : 'bg-card border-border'}`}>
              <div className="flex items-center justify-between">
                <p className={`font-bold ${inputs.buildingUseId === b.id ? 'text-primary' : 'text-foreground'}`}>{b.name}</p>
                <span className="text-xs text-foreground-muted font-semibold">Base: NPR {b.ratePerSqFt}/sqft</span>
              </div>
            </button>
          ))}
        </div>
      );
      default: return null;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Zap size={13}/> Construction Intelligence Hub</p>
          <h1 className="text-3xl font-black text-foreground tracking-tight">Engineer's Estimator</h1>
          <p className="text-foreground-muted mt-1 text-sm">DUDBC Standard 2024–25 Costing Engine for Nepal</p>
        </div>
        
        <div className="flex bg-card border border-border rounded-xl p-1 shadow-sm overflow-hidden">
          {[
            { id: 'estimator', label: 'Estimator', icon: Calculator },
            { id: 'saved',     label: 'Saved',     icon: History },
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === t.id ? 'bg-primary text-white shadow-lg' : 'text-foreground-muted hover:bg-foreground/5'}`}>
              <t.icon size={14}/> {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'estimator' && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* ─── LEFT: Input Wizard ─── */}
          <div className="xl:col-span-2 space-y-4">
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
              {STEPS.map((s, i) => (
                <button key={i} onClick={() => setStep(i)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-2 border transition-all ${i === step ? 'bg-primary/15 border-primary/40 text-primary' : i < step ? 'bg-green-500/10 border-green-500/20 text-green-600' : 'bg-card border-border text-foreground-muted'}`}>
                  {i < step ? <CheckCircle2 size={12}/> : <s.icon size={12}/>} {s.label}
                </button>
              ))}
            </div>

            <div className="card">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
                {(() => { const Icon = STEPS[step].icon; return <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center text-primary"><Icon size={20}/></div>; })()}
                <div>
                  <p className="font-bold text-foreground">{STEPS[step].label} Configuration</p>
                  <p className="text-[10px] text-foreground-muted uppercase font-bold tracking-widest">Step {step + 1} of 5</p>
                </div>
              </div>
              {renderStep()}
              <div className="flex justify-between mt-6 pt-4 border-t border-border">
                <button onClick={() => setStep(Math.max(0, step-1))} disabled={step === 0} className="btn btn-secondary text-xs">← Prev</button>
                {step === 4 ? (
                  <button onClick={() => setIsEstimated(true)} className="btn btn-primary text-xs flex items-center gap-2">Estimate <Calculator size={14}/></button>
                ) : (
                  <button onClick={() => setStep(Math.min(4, step+1))} className="btn btn-primary text-xs flex items-center gap-2">Next Step <ArrowRight size={14}/></button>
                )}
              </div>
            </div>

            <div className="card bg-primary/5 border-primary/20">
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-4">Engineering Snapshot</p>
              <div className="space-y-3">
                {[
                  ['Land Area', `${inputs.landAreaSqFt.toLocaleString()} sq.ft.`],
                  ['Built-up Area', estimate ? `${Math.round(estimate.areas.totalBuiltUpSqFt).toLocaleString()} sq.ft.` : '—'],
                  ['Configuration', `G+${inputs.floors-1} Storey`],
                  ['Quality Spec', MATERIAL_QUALITY.find(q => q.id === inputs.materialQualityId)?.name || '—'],
                  ['Region Zone', NEPAL_REGIONS.find(r => r.id === inputs.regionId)?.name || '—'],
                ].map(([k,v]) => (
                  <div key={k} className="flex justify-between text-xs">
                    <span className="text-foreground-muted font-medium">{k}</span>
                    <span className="text-foreground font-black">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Results ─── */}
          <div className="xl:col-span-3 space-y-5">
            {estimate ? (
              <>
                <div className="card border-primary/30 relative overflow-hidden group" style={{ background: 'linear-gradient(145deg, var(--color-card), rgba(249,115,22,0.05))' }}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700"/>
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
                    <div>
                      <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-2 flex items-center gap-1.5"><Shield size={11}/> Estimated Project Value (Inc. VAT)</p>
                      <p className="text-5xl font-black text-foreground leading-none">{formatNPR(estimate.costs.grandTotal)}</p>
                      <div className="flex items-center gap-3 mt-4">
                        <span className="px-2 py-0.5 rounded-lg bg-foreground/5 border border-border text-[10px] font-bold text-foreground-muted uppercase tracking-wider">≈ NPR {Math.round(estimate.costPerSqFt).toLocaleString()} / sq.ft.</span>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-600 uppercase tracking-wider">{estimate.timeline.totalMonths} Month Project</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <button onClick={() => setShowBOQ(true)} className="btn btn-secondary text-[10px] font-black py-2.5 px-4 uppercase tracking-wider flex items-center gap-2"><Package size={14}/> Engineering BOQ</button>
                      <button onClick={() => setShowTimeline(true)} className="btn btn-secondary text-[10px] font-black py-2.5 px-4 uppercase tracking-wider flex items-center gap-2"><Clock size={14}/> Master Timeline</button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="card">
                    <p className="data-label mb-4 flex items-center gap-2"><BarChart3 size={14}/> Cost Distribution</p>
                    <div className="space-y-4">
                      {[
                        { label: 'Structural', value: estimate.costs.structure, color: 'bg-primary' },
                        { label: 'Finishing',  value: estimate.costs.finishing, color: 'bg-violet-500' },
                        { label: 'MEP/Services', value: estimate.costs.services, color: 'bg-cyan-500' },
                        { label: 'Labour Cost', value: estimate.costs.labour, color: 'bg-emerald-500' },
                      ].map(item => (
                        <div key={item.label}>
                          <div className="flex justify-between text-[11px] font-bold mb-1.5">
                            <span className="text-foreground-muted">{item.label}</span>
                            <span className="text-foreground">{formatNPR(item.value)}</span>
                          </div>
                          <div className="h-1.5 w-full bg-foreground/5 rounded-full overflow-hidden">
                            <div className={`h-full ${item.color} transition-all duration-1000`} style={{ width: `${(item.value / estimate.costs.grandTotal * 100).toFixed(1)}%` }}/>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card flex flex-col justify-center items-center">
                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%" minHeight={0}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={4} dataKey="value">
                            {pieData.map((entry, i) => <Cell key={i} fill={entry.color}/>)}
                          </Pie>
                          <Tooltip formatter={v => formatNPR(v)} contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', fontSize: '10px' }}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2">
                      {pieData.map(d => (
                        <div key={d.name} className="flex items-center gap-2 text-[10px] text-foreground-muted font-bold">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}/> {d.name}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card overflow-hidden p-0 border-border">
                  <div className="p-4 border-b border-border bg-foreground/[0.02] flex justify-between items-center">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground-muted">Detailed Engineering Bill of Quantities</p>
                    <Download size={14} className="text-foreground-muted hover:text-primary cursor-pointer"/>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-foreground/[0.01] border-b border-border">
                        <tr>
                          <th className="px-5 py-3 text-[10px] font-black uppercase text-foreground-muted tracking-widest">Component</th>
                          <th className="px-5 py-3 text-[10px] font-black uppercase text-foreground-muted tracking-widest text-right">Amount (NPR)</th>
                          <th className="px-5 py-3 text-[10px] font-black uppercase text-foreground-muted tracking-widest text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[
                          { l: 'Sub-structure & Civil Works', v: estimate.costs.structure },
                          { l: 'Finishing & Interior Works', v: estimate.costs.finishing },
                          { l: 'Mechanical, Electrical, Plumbing', v: estimate.costs.services },
                          { l: 'Direct Labour (Deployment)', v: estimate.costs.labour },
                          { l: 'Contractor Profit & Overheads', v: estimate.costs.profit + estimate.costs.overhead },
                          { l: 'Engineering Contingency (5%)', v: estimate.costs.contingency },
                        ].map((r, i) => (
                          <tr key={i} className="hover:bg-foreground/[0.01] transition-colors">
                            <td className="px-5 py-3 text-xs font-semibold text-foreground-muted">{r.l}</td>
                            <td className="px-5 py-3 text-xs font-black text-foreground text-right">{formatNPR(r.v)}</td>
                            <td className="px-5 py-3 text-[10px] font-bold text-foreground-muted text-right">{(r.v/estimate.costs.grandTotal*100).toFixed(1)}%</td>
                          </tr>
                        ))}
                        <tr className="bg-primary/5">
                          <td className="px-5 py-4 text-xs font-black text-primary uppercase">Total Estimated Budget</td>
                          <td className="px-5 py-4 text-sm font-black text-primary text-right">{formatNPR(estimate.costs.grandTotal)}</td>
                          <td className="px-5 py-4 text-[10px] font-black text-primary text-right">100%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <button onClick={saveEstimateData} disabled={saving}
                  className={`w-full py-4 rounded-xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-[0.2em] transition-all shadow-xl ${saveSuccess ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-primary text-white shadow-primary/20 hover:scale-[1.01] active:scale-95'}`}>
                  {saveSuccess ? <><CheckCircle2 size={18}/> Estimate Saved to History</> : saving ? 'Processing Engineering Data…' : 'Finalize & Save Estimation'}
                </button>
              </>
            ) : (
              <div className="card flex flex-col items-center justify-center py-24 text-center border-dashed">
                <div className="w-16 h-16 rounded-full bg-foreground/5 flex items-center justify-center mb-6 text-foreground-muted/30">
                  <Calculator size={32}/>
                </div>
                <h3 className="text-lg font-black text-foreground mb-2">Ready to Estimate</h3>
                <p className="text-xs text-foreground-muted max-w-xs mx-auto leading-relaxed">Configure the project parameters on the left to generate a real-time engineering cost breakdown.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'saved' && (
        <div className="space-y-6 animate-fade-in">
          {loadingSaved ? (
            <div className="flex justify-center p-24"><div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"/></div>
          ) : savedEstimates.length === 0 ? (
            <div className="card py-24 text-center border-dashed flex flex-col items-center">
              <History size={48} className="text-foreground-muted/20 mb-4"/>
              <h3 className="text-lg font-black text-foreground">No Saved Estimates</h3>
              <p className="text-xs text-foreground-muted mt-2">Any estimates you save will appear here for future reference.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {savedEstimates.map(e => (
                <div key={e._id} onClick={() => loadEstimate(e)} className="card group hover:border-primary/40 transition-all cursor-pointer relative">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-bold text-sm text-foreground pr-8">{e.title}</h3>
                    <button onClick={(ev) => deleteEstimate(e._id, ev)} className="text-foreground-muted hover:text-red-500 absolute top-4 right-4 p-1 rounded hover:bg-red-500/10">
                      <Trash2 size={14}/>
                    </button>
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground-muted">Total Cost</span>
                      <span className="font-black text-primary">{formatNPR(e.costs?.grandTotal || 0)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground-muted">Est. Timeline</span>
                      <span className="font-bold text-foreground">{e.timelineSnapshot?.totalMonths || 0} Months</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground-muted">Area</span>
                      <span className="font-bold text-foreground">{Math.round(e.areas?.totalBuiltUpSqFt || 0).toLocaleString()} sq.ft</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border flex justify-between items-center text-xs">
                    <span className="text-foreground-muted/60">{new Date(e.createdAt).toLocaleDateString()}</span>
                    <span className="text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity">Load Estimate →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showBOQ && estimate && <BOQModal estimate={estimate} onClose={() => setShowBOQ(false)}/>}
      {showTimeline && estimate && <TimelineModal estimate={estimate} onClose={() => setShowTimeline(false)}/>}
    </div>
  );
};

export default SmartCostEstimator;
