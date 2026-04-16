import React, { useState } from 'react';
import {
  Database, Edit3, Save, RefreshCw, TrendingUp, TrendingDown,
  MapPin, Package, Users, AlertTriangle, Check, X, Info
} from 'lucide-react';
import axios from 'axios';
import { NEPAL_REGIONS } from '../../services/estimatorService.js';

const RatesDashboard = () => {
  const [rates, setRates] = useState({});
  const [loading, setLoading] = useState(true);
  const [editKey, setEditKey] = useState(null);
  const [editVal, setEditVal] = useState('');
  const [category, setCategory] = useState('All');
  const [saved, setSaved] = useState(false);

  React.useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const res = await axios.get('/api/rates');
      const rateList = res.data.success ? res.data.data : (res.data || []);
      const ratesMap = rateList.reduce((acc, r) => { acc[r.key] = r; return acc; }, {});
      setRates(ratesMap);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const filtered = Object.values(rates).filter(r => category === 'All' || r.category === category);
  const materials = Object.values(rates).filter(r => r.category === 'material');
  const labour    = Object.values(rates).filter(r => r.category === 'labour');

  const startEdit = (key) => { setEditKey(key); setEditVal(rates[key].rate.toString()); };

  const saveEdit = async (key) => {
    const n = Number(editVal);
    if (!n || n <= 0) return;
    try {
      const res = await axios.put(`/api/rates/${key}`, { rate: n, trend: 'stable' });
      const updatedRate = res.data.success ? res.data.data : res.data;
      const updated = { ...rates, [key]: updatedRate };
      setRates(updated);
      setEditKey(null);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { console.error('Failed to update rate'); }
  };

  const reset = async () => {
    // In production, would trigger init command
    // await axios.post('http://localhost:5000/api/rates/init', { defaultRates: [...] });
    // fetchRates();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Database size={12}/> Nepal Rate System</p>
          <h1 className="text-3xl font-black text-foreground">Dynamic Rate Management</h1>
          <p className="text-foreground-muted mt-1 text-sm">Edit and track Nepal-specific material & labour rates. Changes apply instantly to all estimates.</p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-emerald-600 dark:text-emerald-400 text-sm font-semibold flex items-center gap-1"><Check size={14}/> Saved</span>}
          <button onClick={reset} className="btn btn-secondary flex items-center gap-2 text-xs"><RefreshCw size={13}/> Reset Defaults</button>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"/></div>
      ) : (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Material Items',      value: materials.length, color: 'text-primary',   icon: <Package size={18}/> },
          { label: 'Labour Categories',   value: labour.length,    color: 'text-blue-600 dark:text-blue-400',   icon: <Users size={18}/> },
          { label: 'Avg Material Rate',   value: `NPR ${Math.round(materials.reduce((s,r)=>s+r.rate,0)/materials.length).toLocaleString()}`, color: 'text-amber-500', icon: <TrendingUp size={18}/> },
          { label: 'Avg Labour/Day',      value: `NPR ${Math.round(labour.reduce((s,r)=>s+r.rate,0)/labour.length).toLocaleString()}`,    color: 'text-emerald-600 dark:text-emerald-400', icon: <TrendingUp size={18}/> },
        ].map(s => (
          <div key={s.label} className="card">
            <div className={`mb-2 ${s.color}`}>{s.icon}</div>
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-foreground-muted text-xs mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Rates Table */}
        <div className="xl:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="font-bold text-foreground flex items-center gap-2"><Database size={15} className="text-primary"/> Rate Schedule</h2>
            <div className="flex gap-2">
              {['All','material','labour'].map(c => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all capitalize ${category === c ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-card border-border text-foreground-muted hover:border-primary/30'}`}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-foreground/3">
                  {['Item','Unit','Rate (NPR)','Trend','Updated','Edit'].map((h,i) => (
                    <th key={h} className={`py-3 ${i===0?'px-6 text-left':'px-3 text-center'} text-xs font-black text-foreground-muted uppercase tracking-wider`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.key} className="border-b border-border hover:bg-foreground/2 transition-colors group">
                    <td className="py-3 px-6">
                      <p className="text-foreground font-semibold">{r.name}</p>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${r.category === 'labour' ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'bg-primary/15 text-primary'}`}>{r.category}</span>
                    </td>
                    <td className="py-3 px-3 text-center text-foreground-muted text-xs">{r.unit}</td>
                    <td className="py-3 px-3 text-center">
                      {editKey === r.key ? (
                        <div className="flex items-center gap-1 justify-center">
                          <input type="number" value={editVal} onChange={e => setEditVal(e.target.value)}
                            autoFocus onKeyDown={e => { if(e.key==='Enter') saveEdit(r.key); if(e.key==='Escape') setEditKey(null); }}
                            className="w-20 text-right text-sm" style={{ padding: '0.25rem 0.5rem' }}/>
                          <button onClick={() => saveEdit(r.key)} className="text-emerald-600 hover:text-emerald-500 p-1"><Check size={13}/></button>
                          <button onClick={() => setEditKey(null)} className="text-red-500 hover:text-red-400 p-1"><X size={13}/></button>
                        </div>
                      ) : (
                        <span className="text-foreground font-bold">{r.rate.toLocaleString()}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {r.trend === 'up' && <TrendingUp size={14} className="text-red-500 mx-auto"/>}
                      {r.trend === 'down' && <TrendingDown size={14} className="text-emerald-600 mx-auto"/>}
                      {r.trend === 'stable' && <span className="text-foreground-muted text-xs">—</span>}
                    </td>
                    <td className="py-3 px-3 text-center text-foreground-muted text-xs">{r.lastUpdated}</td>
                    <td className="py-3 px-3 text-center">
                      <button onClick={() => startEdit(r.key)}
                        className="p-1.5 rounded-lg text-foreground-muted hover:text-primary hover:bg-primary/10 transition-all opacity-0 group-hover:opacity-100">
                        <Edit3 size={12}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {/* Right Panel */}
        <div className="space-y-5">
          {/* Regional Multipliers */}
          <div className="card">
            <h3 className="font-bold text-foreground text-sm mb-4 flex items-center gap-2"><MapPin size={14} className="text-primary"/> Regional Multipliers</h3>
            <div className="space-y-3">
              {NEPAL_REGIONS.map(r => (
                <div key={r.id}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-foreground-muted text-xs font-semibold">{r.name}</span>
                    <span className={`text-xs font-bold ${r.multiplier > 1.1 ? 'text-red-500' : r.multiplier > 1 ? 'text-amber-500' : r.multiplier > 0.9 ? 'text-foreground-muted' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {r.multiplier.toFixed(2)}x
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-foreground/10 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${r.multiplier > 1.1 ? 'bg-red-500' : r.multiplier > 1 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${(r.multiplier/1.4)*100}%` }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sources */}
          <div className="card">
            <h3 className="font-bold text-foreground text-sm mb-3 flex items-center gap-2"><Info size={14} className="text-blue-500"/> Rate Sources</h3>
            <div className="space-y-2.5 text-xs text-foreground-muted">
              {[
                ['Material Rates', 'Nepal Trade & Export Promotion Centre, 2024–25'],
                ['Labour Rates', 'Dept. of Labour, Nepal — 2024'],
                ['Regional Data', 'DUDBC District Rate Analysis, 2024'],
                ['VAT Rate', 'Nepal IRD — 13%'],
              ].map(([l,s]) => (
                <div key={l} className="border-b border-border pb-2 last:border-0">
                  <p className="font-semibold text-foreground">{l}</p>
                  <p>{s}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5"/>
            <p className="text-xs text-amber-700 dark:text-amber-300">Rate changes are saved locally and apply to all future estimates. Use Reset to restore official DUDBC rates.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RatesDashboard;
