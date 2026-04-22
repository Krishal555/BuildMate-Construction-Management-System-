import React, { useState, useMemo } from 'react';
import {
  Calculator, MapPin, Building2, Layers, Star, Target,
  Download, ArrowRight, CheckCircle2, Clock, Package,
  BarChart3, Bot, Zap, Info, AlertCircle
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
  const [step, setStep] = useState(0);
  const [showBOQ, setShowBOQ] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [inputs, setInputs] = useState({
    landAreaSqFt: 1800,
    floors: 2,
    regionId: 'kathmandu_valley',
    materialQualityId: 'standard',
    buildingUseId: 'residential',
    coveredAreaPercent: 70,
  });

  const set = (k, v) => setInputs(p => ({ ...p, [k]: v }));

  const [dbRates, setDbRates] = useState(BASE_RATES);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [ratesError, setRatesError] = useState(null);

  React.useEffect(() => {
    axios.get('/api/rates')
      .then(res => {
        const customRates = res.data.reduce((acc, r) => { acc[r.key] = r; return acc; }, {});
        setDbRates({ ...BASE_RATES, ...customRates });
        setRatesError(null);
      })
      .catch(err => {
        console.error(err);
        setRatesError("Failed to fetch custom rates. Using defaults.");
      });
  }, []);

  const estimate = useMemo(() =>
    inputs.landAreaSqFt >= 100 ? generateEstimate(inputs, dbRates) : null,
    [inputs, dbRates]
  );

  const saveEstimateData = async () => {
    if (!estimate || saving) return;
    setSaving(true);
    try {
      await axios.post('/api/estimates', {
        title: `${inputs.floors}-Storey ${BUILDING_USE.find(b=>b.id===inputs.buildingUseId)?.name}`,
        inputs,
        areas: estimate.areas,
        costs: estimate.costs,
        costPerSqFt: estimate.costPerSqFt,
        boqSnapshot: estimate.boq,
        timelineSnapshot: estimate.timeline
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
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
              className="text-xl font-black" min="100" />
            <p className="text-xs text-foreground-muted mt-1">1 Anna = 342 sq.ft &nbsp;|&nbsp; 1 Ropani = 5,476 sq.ft</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1000, 2000, 3000, 5000].map(v => (
              <button key={v} onClick={() => set('landAreaSqFt', v)}
                className={`py-2 rounded-xl text-sm font-bold border transition-all ${inputs.landAreaSqFt === v ? 'bg-primary/15 border-primary/50 text-primary' : 'bg-card border-border text-foreground-muted hover:border-primary/30'}`}>
                {v.toLocaleString()}
              </button>
            ))}
          </div>
          <div>
            <label className="data-label block mb-1">Floor Coverage (FAR) — {inputs.coveredAreaPercent}%</label>
            <input type="range" min="40" max="85" value={inputs.coveredAreaPercent}
              onChange={e => set('coveredAreaPercent', Number(e.target.value))}
              className="w-full accent-primary" />
            <div className="flex justify-between text-xs text-foreground-muted mt-1">
              <span>40% sparse</span><span>85% dense</span>
            </div>
          </div>
        </div>
      );
      case 1: return (
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-2">
            {[1,2,3,4,5].map(f => (
              <button key={f} onClick={() => set('floors', f)}
                className={`py-4 rounded-xl font-black text-base border transition-all flex flex-col items-center gap-1 ${inputs.floors === f ? 'bg-primary/15 border-primary/50 text-primary shadow-lg shadow-primary/10' : 'bg-card border-border text-foreground-muted hover:border-primary/25'}`}>
                {f}
                <span className="text-[9px] font-semibold">{f === 1 ? 'Ground' : `G+${f-1}`}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
            <Info size={15} className="text-blue-500 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-600 dark:text-blue-300">Each additional floor increases structural cost by ~5% per NBC 105:2020 seismic requirements.</p>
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
              <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${r.multiplier > 1 ? 'bg-red-500/15 text-red-500' : r.multiplier < 0.9 ? 'bg-green-500/15 text-green-500' : 'bg-foreground/5 text-foreground-muted'}`}>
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
              className={`w-full px-4 py-3.5 rounded-xl border transition-all text-left ${inputs.materialQualityId === q.id ? 'bg-primary/10 border-primary/40' : 'bg-card border-border hover:border-primary/25'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-bold ${inputs.materialQualityId === q.id ? 'text-primary' : 'text-foreground'}`}>{q.name}</p>
                  <p className="text-xs text-foreground-muted mt-0.5">{q.description}</p>
                </div>
                <span className="text-xs font-bold text-foreground-muted">{q.multiplier}x</span>
              </div>
            </button>
          ))}
        </div>
      );
      case 4: return (
        <div className="space-y-3">
          {BUILDING_USE.map(b => (
            <button key={b.id} onClick={() => set('buildingUseId', b.id)}
              className={`w-full px-4 py-3.5 rounded-xl border transition-all text-left ${inputs.buildingUseId === b.id ? 'bg-primary/10 border-primary/40' : 'bg-card border-border hover:border-primary/25'}`}>
              <div className="flex items-center justify-between">
                <p className={`font-bold ${inputs.buildingUseId === b.id ? 'text-primary' : 'text-foreground'}`}>{b.name}</p>
                <span className="text-xs text-foreground-muted font-semibold">~NPR {b.ratePerSqFt.toLocaleString()}/sqft</span>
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
      <div className="mb-8">
        <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Zap size={13}/> Nepal Construction Intelligence</p>
        <h1 className="text-3xl font-black text-foreground">Smart Cost Estimator</h1>
        <p className="text-foreground-muted mt-1 text-sm">Engineering-grade cost estimation aligned with DUDBC &amp; DoR Schedule of Rates 2024–25</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* ─── LEFT: Input Wizard ─── */}
        <div className="xl:col-span-2 space-y-4">
          {/* Step pills */}
          <div className="flex gap-1.5">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <button key={i} onClick={() => setStep(i)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition-all ${i === step ? 'bg-primary/15 border-primary/40 text-primary' : i < step ? 'bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400' : 'bg-card border-border text-foreground-muted'}`}>
                  {i < step ? <CheckCircle2 size={12}/> : <Icon size={12}/>}
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
              );
            })}
          </div>

          {/* Step card */}
          <div className="card">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-border">
              {(() => { const Icon = STEPS[step].icon; return <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center text-primary"><Icon size={18}/></div>; })()}
              <div>
                <p className="font-bold text-foreground">{['Land Area', 'Number of Floors', 'Project Location', 'Material Quality', 'Building Use'][step]}</p>
                <p className="text-xs text-foreground-muted">{['Set plot size and floor coverage', 'How many floors will you build?', 'Region determines transport costs', 'Spec grade affects all costs', 'Building purpose affects base rate'][step]}</p>
              </div>
            </div>
            {renderStep()}
            <div className="flex justify-between mt-5 pt-4 border-t border-border">
              <button onClick={() => setStep(Math.max(0, step-1))} disabled={step === 0}
                className="btn btn-secondary disabled:opacity-30">← Back</button>
              <button onClick={() => setStep(Math.min(4, step+1))} disabled={step === 4}
                className="btn btn-primary disabled:opacity-40 flex items-center gap-2">
                Next <ArrowRight size={14}/>
              </button>
            </div>
          </div>

          {/* Quick summary */}
          <div className="card">
            <p className="data-label mb-3">Input Summary</p>
            <div className="space-y-2 text-sm">
              {[
                ['Land Area', `${inputs.landAreaSqFt.toLocaleString()} sq.ft.`],
                ['Built-up Area', estimate ? `${Math.round(estimate.areas.totalBuiltUpSqFt).toLocaleString()} sq.ft.` : '—'],
                ['Floors', `G+${inputs.floors-1} (${inputs.floors} floor${inputs.floors>1?'s':''})`],
                ['Location', NEPAL_REGIONS.find(r => r.id === inputs.regionId)?.name || '—'],
                ['Quality', MATERIAL_QUALITY.find(q => q.id === inputs.materialQualityId)?.name || '—'],
              ].map(([k,v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-foreground-muted">{k}</span>
                  <span className="text-foreground font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── RIGHT: Results ─── */}
        <div className="xl:col-span-3 space-y-5">
          {estimate ? (
            <>
              {/* Grand Total Hero */}
              <div className="card border-primary/20" style={{ background: 'linear-gradient(135deg, rgba(249,115,22,0.08), transparent)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="data-label flex items-center gap-1.5 mb-2"><Target size={11}/> Grand Total (Inc. VAT 13%)</p>
                    <p className="text-4xl font-black text-primary">{formatNPR(estimate.costs.grandTotal)}</p>
                    <p className="text-foreground-muted text-sm mt-1.5">≈ NPR {Math.round(estimate.costPerSqFt).toLocaleString()} per sq.ft. built-up</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="badge badge-success flex items-center gap-1"><Clock size={10}/> {estimate.timeline.totalMonths} months</span>
                    <span className="badge badge-neutral">{Math.round(estimate.areas.totalBuiltUpSqFt).toLocaleString()} sq.ft. BUA</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-border">
                  {[
                    ['Construction', estimate.costs.construction],
                    ['Overhead + Contingency', estimate.costs.overhead + estimate.costs.contingency],
                    ['VAT (13%)', estimate.costs.vat],
                  ].map(([k,v]) => (
                    <div key={k}>
                      <p className="text-xs text-foreground-muted">{k}</p>
                      <p className="text-foreground font-bold text-sm mt-0.5">{formatNPR(v)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Breakdown + Pie */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="card">
                  <p className="data-label flex items-center gap-1.5 mb-4"><BarChart3 size={12}/> Cost Breakdown</p>
                  <div className="space-y-3">
                    {[
                      { label: 'Structural Work',  value: estimate.costs.structure,   pct: estimate.costs.structure / estimate.costs.grandTotal,   color: 'bg-primary' },
                      { label: 'Finishing',        value: estimate.costs.finishing,   pct: estimate.costs.finishing / estimate.costs.grandTotal,   color: 'bg-violet-500' },
                      { label: 'MEP Services',     value: estimate.costs.services,    pct: estimate.costs.services / estimate.costs.grandTotal,    color: 'bg-cyan-500' },
                      { label: 'Labour',           value: estimate.costs.labour,      pct: estimate.costs.labour / estimate.costs.grandTotal,      color: 'bg-emerald-500' },
                      { label: 'Overhead (8%)',    value: estimate.costs.overhead,    pct: estimate.costs.overhead / estimate.costs.grandTotal,    color: 'bg-amber-500' },
                      { label: 'Contingency (5%)', value: estimate.costs.contingency, pct: estimate.costs.contingency / estimate.costs.grandTotal, color: 'bg-red-500' },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-foreground-muted">{item.label}</span>
                          <span className="text-foreground font-semibold">{formatNPR(item.value)}</span>
                        </div>
                        <div className="w-full h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full transition-all duration-700`} style={{ width: `${(item.pct*100).toFixed(1)}%` }}/>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <p className="data-label mb-3">Distribution</p>
                  <div style={{ width: '100%', height: 160, minWidth: 0 }}>
                    <ResponsiveContainer width="100%" height="100%" minHeight={0}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={68} paddingAngle={3} dataKey="value">
                          {pieData.map((entry, i) => <Cell key={i} fill={entry.color}/>)}
                        </Pie>
                        <Tooltip formatter={v => formatNPR(v)}
                          contentStyle={{ backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-foreground)', fontSize: 11 }}/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-2">
                    {pieData.map((d) => (
                      <div key={d.name} className="flex items-center gap-1.5 text-xs text-foreground-muted">
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }}/>
                        {d.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detail Table */}
              <div className="card">
                <p className="data-label mb-4">Detailed Cost Sheet</p>
                <div className="overflow-x-auto">
                  <table className="data-table w-full">
                    <thead>
                      <tr>
                        <th>Cost Item</th>
                        <th className="text-right">Amount</th>
                        <th className="text-right">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: 'Structural Work (RCC, Brickwork)', value: estimate.costs.structure },
                        { label: 'Finishing (Plaster, Paint, Tiles)', value: estimate.costs.finishing },
                        { label: 'Services (Plumbing, Electrical)', value: estimate.costs.services },
                        { label: 'Labour & Manpower', value: estimate.costs.labour },
                        { label: 'Overhead & Engineering (8%)', value: estimate.costs.overhead },
                        { label: 'Contingency Buffer (5%)', value: estimate.costs.contingency },
                        { label: "Contractor's Profit (7%)", value: estimate.costs.profit },
                      ].map((row) => (
                        <tr key={row.label}>
                          <td className="text-foreground-muted">{row.label}</td>
                          <td className="text-right text-foreground font-semibold">{formatNPR(row.value)}</td>
                          <td className="text-right text-foreground-muted text-xs">{(row.value/estimate.costs.grandTotal*100).toFixed(1)}%</td>
                        </tr>
                      ))}
                      <tr className="border-t-2" style={{ borderColor: 'var(--color-border)' }}>
                        <td className="font-bold text-foreground">Sub-Total</td>
                        <td className="text-right font-bold text-foreground">{formatNPR(estimate.costs.subtotal)}</td>
                        <td className="text-right text-foreground-muted text-xs">{(estimate.costs.subtotal/estimate.costs.grandTotal*100).toFixed(1)}%</td>
                      </tr>
                      <tr>
                        <td className="text-blue-600 dark:text-blue-400 font-semibold">VAT @ 13%</td>
                        <td className="text-right text-blue-600 dark:text-blue-400 font-semibold">{formatNPR(estimate.costs.vat)}</td>
                        <td className="text-right text-foreground-muted text-xs">{(estimate.costs.vat/estimate.costs.grandTotal*100).toFixed(1)}%</td>
                      </tr>
                      <tr className="bg-primary/5">
                        <td className="font-black text-primary uppercase tracking-wide">Grand Total (Inc. VAT)</td>
                        <td className="text-right font-black text-primary text-base">{formatNPR(estimate.costs.grandTotal)}</td>
                        <td className="text-right text-foreground-muted text-xs">100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-3 gap-4">
                <button onClick={() => setShowBOQ(true)}
                  className="btn btn-secondary flex items-center justify-center gap-2 py-3">
                  <Package size={17}/> View Full BOQ
                </button>
                <button onClick={() => setShowTimeline(true)}
                  className="btn btn-secondary flex items-center justify-center gap-2 py-3">
                  <Clock size={17}/> View Timeline
                </button>
                <button onClick={saveEstimateData} disabled={saving}
                  className={`btn flex items-center justify-center gap-2 py-3 ${saveSuccess ? 'btn-secondary text-emerald-600 dark:text-emerald-400' : 'btn-primary'}`}>
                  {saveSuccess ? <><CheckCircle2 size={17}/> Saved Successfully</> : 'Save Estimate'}
                </button>
              </div>
            </>
          ) : (
            <div className="card flex flex-col items-center justify-center py-16 text-center">
              <Calculator size={52} className="text-foreground-muted/30 mb-4"/>
              <p className="text-foreground-muted font-semibold">Fill in the project details</p>
              <p className="text-foreground-muted/60 text-sm mt-1">Your real-time estimate will appear here</p>
            </div>
          )}
        </div>
      </div>

      {showBOQ && estimate && <BOQModal estimate={estimate} onClose={() => setShowBOQ(false)}/>}
      {showTimeline && estimate && <TimelineModal estimate={estimate} onClose={() => setShowTimeline(false)}/>}
    </div>
  );
};

export default SmartCostEstimator;
