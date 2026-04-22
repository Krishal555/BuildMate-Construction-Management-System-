import React, { useState } from 'react';
import { Package, Plus, Trash2, TrendingUp, AlertTriangle, BarChart3, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { formatNPR } from '../../services/estimatorService.js';
import axios from 'axios';

const INITIAL = [
  { id:1, name:'OPC Cement (Bags)',     unit:'Bags',   allocated:1200, used:890,   rate:780,  category:'Structural', color:'#f97316' },
  { id:2, name:'TMT Steel Rebar',       unit:'Kg',     allocated:8500, used:6200,  rate:115,  category:'Structural', color:'#ef4444' },
  { id:3, name:'First Class Bricks',    unit:'Nos',    allocated:45000,used:38000, rate:18,   category:'Masonry',    color:'#f59e0b' },
  { id:4, name:'River Sand',            unit:'Cu.Ft.', allocated:3200, used:2100,  rate:90,   category:'Structural', color:'#84cc16' },
  { id:5, name:'Stone Aggregate',       unit:'Cu.Ft.', allocated:2500, used:1800,  rate:100,  category:'Structural', color:'#06b6d4' },
  { id:6, name:'Interior Paint',        unit:'Liters', allocated:500,  used:120,   rate:350,  category:'Finishing',  color:'#8b5cf6' },
  { id:7, name:'Plaster Sand',          unit:'Cu.Ft.', allocated:1500, used:400,   rate:70,   category:'Plastering', color:'#ec4899' },
  { id:8, name:'Binding Wire',          unit:'Kg',     allocated:120,  used:88,    rate:145,  category:'Structural', color:'#10b981' },
];

const STATUS = { critical:'#ef4444', warning:'#f59e0b', good:'#10b981', over:'#8b5cf6' };
const getStatus = (u,a) => { const p=(u/a)*100; return p>100?'over':p>85?'critical':p>65?'warning':'good'; };
const statusLabel = { critical:'Critical', warning:'Monitor', good:'On Track', over:'Over Budget' };

const BLANK = { name:'', unit:'Bags', allocated:'', used:'', rate:'', category:'Structural' };

const MaterialTracker = ({ projectId, highlightId }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    fetchMaterials();
  }, [projectId]);

  // Handle auto-scroll to highlighted item
  React.useEffect(() => {
    if (!loading && highlightId && items.length > 0) {
      const el = document.getElementById(`material-${highlightId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, highlightId, items]);

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const url = projectId 
        ? `/api/materials?projectId=${projectId}`
        : '/api/materials';
        
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      const materialList = res.data.data || [];
      const mapped = materialList.map(m => ({ ...m, id: m._id }));
      
      // If we are in project mode, don't show generic INITIAL if empty
      if (projectId) {
        setItems(mapped);
      } else {
        setItems(mapped.length > 0 ? mapped : INITIAL);
      }
    } catch (err) {
      console.error(err);
      if (!projectId) setItems(INITIAL); 
    } finally {
      setLoading(false);
    }
  };

  const totalAlloc = items.reduce((s,m) => s + (Number(m.allocated) || 0) * (Number(m.rate) || 0), 0);
  const totalUsed  = items.reduce((s,m) => s + (Number(m.used) || 0) * (Number(m.rate) || 0), 0);
  const remaining  = totalAlloc - totalUsed;
  const overallPct = totalAlloc > 0 ? (totalUsed / totalAlloc) * 100 : 0;

  const chart = items.map(m => ({
    name: m.name.split(' ').slice(0,2).join(' '),
    Used: Number(m.used) || 0, Allocated: Number(m.allocated) || 0, fill: m.color,
  }));

  const updateUsed = async (id, val) => {
    const rawVal = Number(val);
    setItems(p => p.map(m => m.id === id ? { ...m, used: rawVal } : m));
    try {
      if (typeof id === 'string') {
        await axios.put(`/api/materials/${id}`, { used: rawVal }, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      }
    } catch(e) { console.error(e); }
  };

  const remove = async (id) => {
    setItems(p => p.filter(m => m.id !== id));
    try {
      if (typeof id === 'string') {
        await axios.delete(`/api/materials/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
      }
    } catch(e) { console.error(e); }
  };

  const handleAdd = async () => {
    // Disabled manual addition as per new procurement policy
    return;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1 flex items-center gap-1.5"><Package size={12}/> Material Management</p>
          <h1 className="text-3xl font-black text-foreground">Material Tracker</h1>
          <p className="text-foreground-muted mt-1 text-sm">Monitor material consumption vs. allocation with real-time cost tracking</p>
        </div>
      </div>

      {/* Summary */}
      {loading ? (
        <div className="flex justify-center p-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"/></div>
      ) : (
      <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label:'Total Budget',   value: formatNPR(totalAlloc), color:'text-foreground' },
          { label:'Cost Used',      value: formatNPR(totalUsed),  color:'text-primary',   sub:`${overallPct.toFixed(1)}% consumed` },
          { label:'Remaining',      value: formatNPR(remaining),  color: remaining < 0 ? 'text-rose-500' : 'text-emerald-500', sub: remaining < 0 ? '⚠ Over budget' : 'Available' },
          { label:'Inventory Health', value: `${(100 - overallPct).toFixed(0)}%`, color: (100 - overallPct) < 15 ? 'text-rose-500' : 'text-emerald-500', sub: `${items.length} materials tracked` },
        ].map(s => (
          <div key={s.label} className="card p-5">
            <p className="data-label mb-1">{s.label}</p>
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
            {s.sub && <p className="text-foreground-muted text-xs mt-0.5">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Overall progress */}
      <div className="card p-6 mb-6">
        <div className="flex justify-between items-center mb-2">
          <p className="text-sm font-bold text-foreground">Overall Material Consumption</p>
          <span className={`text-sm font-bold ${overallPct > 85 ? 'text-rose-500' : overallPct > 65 ? 'text-amber-500' : 'text-emerald-500'}`}>{overallPct.toFixed(1)}%</span>
        </div>
        <div className="w-full h-3 bg-foreground/10 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-1000"
            style={{ width:`${Math.min(100,overallPct)}%`, backgroundColor: overallPct>85?'#ef4444':overallPct>65?'#f59e0b':'#10b981' }}/>
        </div>
        <div className="flex justify-between mt-1.5 text-xs text-foreground-muted">
          <span>{formatNPR(totalUsed)} used</span>
          <span>{formatNPR(totalAlloc)} allocated</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Items list */}
        <div className="xl:col-span-2 space-y-3">
          {items.map(m => {
            const pct = (m.used/m.allocated)*100;
            const status = getStatus(m.used, m.allocated);
            return (
              <div 
                key={m.id} 
                id={`material-${m.id}`}
                className={`card border transition-all group ${status==='critical'||status==='over'?'border-red-500/25':status==='warning'?'border-amber-500/20':'border-border'} ${m.id === highlightId ? 'border-primary shadow-2xl shadow-primary/20 z-10 scale-[1.02]' : ''}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-10 rounded-full shrink-0" style={{ backgroundColor: m.color }}/>
                    <div>
                      <p className="text-foreground font-bold">{m.name}</p>
                      <p className="text-foreground-muted text-xs">{m.category} · {m.unit} @ NPR {(m.rate || 0).toLocaleString()}/{m.unit}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="badge text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ color: STATUS[status], backgroundColor: STATUS[status]+'20', border:`1px solid ${STATUS[status]}40` }}>
                      {statusLabel[status]}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 bg-foreground/10 rounded-full overflow-hidden mb-3">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width:`${Math.min(100,pct)}%`, backgroundColor: STATUS[status] }}/>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                  <div>
                    <p className="data-label mb-1">Used Total</p>
                    <div className="flex items-center gap-1">
                      <p className="text-sm font-black text-foreground">{m.used.toLocaleString()} <span className="text-foreground-muted font-medium ml-1">{m.unit}</span></p>
                    </div>
                  </div>
                  <div>
                    <p className="data-label mb-1">Stock Left</p>
                    <p className={`text-sm font-bold ${m.allocated - m.used < 10 ? 'text-red-500' : 'text-emerald-500'}`}>
                      {(m.allocated - m.used).toLocaleString()} {m.unit}
                    </p>
                  </div>
                  <div>
                    <p className="data-label mb-1">Purchased</p>
                    <p className="text-foreground font-semibold">{m.allocated.toLocaleString()} {m.unit}</p>
                  </div>
                  <div>
                    <p className="data-label mb-1">Cost Used</p>
                    <p className="text-foreground font-semibold">{formatNPR(m.used*m.rate)}</p>
                    <p className="text-foreground-muted">of {formatNPR(m.allocated*m.rate)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right panel */}
        <div className="space-y-5">
          <div className="card">
            <p className="data-label flex items-center gap-1.5 mb-4"><BarChart3 size={11}/> Usage vs Allocated</p>
            <div style={{ width: '100%', height: 220, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%" minHeight={0}>
                <BarChart data={chart} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false}/>
                  <XAxis type="number" tick={{ fill:'var(--color-foreground-muted)', fontSize:10 }} axisLine={false} tickLine={false}/>
                  <YAxis type="category" dataKey="name" tick={{ fill:'var(--color-foreground)', fontSize:10 }} width={75} axisLine={false} tickLine={false}/>
                  <Tooltip contentStyle={{ backgroundColor:'var(--color-card)', border:'1px solid var(--color-border)', borderRadius: '0.75rem', color:'var(--color-foreground)', fontSize:'0.8125rem', boxShadow:'0 4px 20px rgba(0,0,0,0.15)' }} cursor={{fill: 'var(--color-overlay)'}}/>
                  <Bar dataKey="Allocated" fill="var(--color-foreground-muted)" opacity={0.2} radius={[0,4,4,0]}/>
                  <Bar dataKey="Used" radius={[0,4,4,0]}>{chart.map((e,i) => <Cell key={i} fill={items[i]?.color||'--color-primary'}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <p className="data-label flex items-center gap-1.5 mb-3"><AlertTriangle size={11}/> Alerts</p>
            <div className="space-y-2">
              {items.filter(m => getStatus(m.used,m.allocated) !== 'good').map(m => {
                const s = getStatus(m.used,m.allocated);
                return (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ backgroundColor:STATUS[s]+'15', border:`1px solid ${STATUS[s]}30` }}>
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor:STATUS[s] }}/>
                    <div className="text-xs">
                      <p className="text-foreground font-semibold">{m.name}</p>
                      <p style={{ color:STATUS[s] }}>{((m.used/m.allocated)*100).toFixed(0)}% consumed</p>
                    </div>
                  </div>
                );
              })}
              {items.every(m => getStatus(m.used,m.allocated)==='good') && (
                <div className="flex items-center gap-2 text-emerald-500 text-xs">
                  <CheckCircle2 size={13}/> All materials on track
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      {/* Manual Add Disabled */}
    </div>
  );
};

export default MaterialTracker;
