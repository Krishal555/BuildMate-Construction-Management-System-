import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Plus, 
  Trash2, 
  TrendingUp, 
  AlertTriangle, 
  BarChart3, 
  CheckCircle2,
  DollarSign,
  TrendingDown,
  Layers,
  Compass,
  FileText,
  Info
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { formatNPR } from '../../services/estimatorService.js';
import axios from 'axios';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';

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
const statusLabel = { critical:'Critical', warning:'Monitor', good:'On Track', over:'Over Allocated' };

const BLANK = { name:'', unit:'Bags', allocated:'', used:'', rate:'', category:'Structural' };

const MaterialTracker = ({ projectId, highlightId }) => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMaterials();
  }, [projectId]);

  // Handle auto-scroll to highlighted item
  useEffect(() => {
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
    <div className={projectId ? "space-y-6" : "max-w-7xl mx-auto py-6 px-4 sm:px-6 space-y-6 animate-in fade-in duration-300"}>
      {!projectId && (
        <PageHeader
          className="mb-8"
          eyebrow="Inventory Logistics"
          title="Material Consumption Tracker"
          description="Monitor structural, finishing, and masonry allocations vs active field usage metrics."
        />
      )}

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin"/></div>
      ) : (
      <>
      {/* Dynamic Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label:'Total Budget Allocation',   value: formatNPR(totalAlloc), icon: <DollarSign size={13} />, color:'text-foreground' },
          { label:'Aggregated Expenses',      value: formatNPR(totalUsed),  icon: <TrendingUp size={13} />, color:'text-primary',   sub:`${overallPct.toFixed(1)}% consumed` },
          { label:'Remaining Reserves',      value: formatNPR(remaining),  icon: remaining < 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />, color: remaining < 0 ? 'text-rose-500' : 'text-emerald-500', sub: remaining < 0 ? '⚠ Limit Overrun' : 'Within Budget' },
          { label:'Stock Buffer Health', value: `${(100 - overallPct).toFixed(0)}%`, icon: <Package size={13} />, color: (100 - overallPct) < 15 ? 'text-rose-500' : 'text-emerald-500', sub: `${items.length} materials tracked` },
        ].map(s => (
          <Card key={s.label} className="p-5 space-y-1.5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted flex items-center gap-1.5">{s.icon}{s.label}</p>
            <p className={`text-sm md:text-base font-bold font-mono leading-none ${s.color}`}>{s.value}</p>
            {s.sub && <p className="text-[10px] text-foreground-muted font-semibold mt-0.5">{s.sub}</p>}
          </Card>
        ))}
      </div>

      {/* Progress Card */}
      <Card className="p-6 shadow-2xs space-y-3">
        <div className="flex justify-between items-center">
          <p className="text-xs font-bold text-foreground">Global Project Material Consumption</p>
          <span className={`text-xs font-bold ${overallPct > 85 ? 'text-rose-500' : overallPct > 65 ? 'text-amber-500' : 'text-emerald-500'}`}>{overallPct.toFixed(1)}%</span>
        </div>
        <div className="w-full h-2.5 bg-foreground/10 rounded-full overflow-hidden shadow-2xs">
          <div className="h-full rounded-full transition-all duration-1000"
            style={{ width:`${Math.min(100,overallPct)}%`, backgroundColor: overallPct>85?'#ef4444':overallPct>65?'#f59e0b':'#10b981' }}/>
        </div>
        <div className="flex justify-between mt-1 text-[11px] font-bold text-foreground-muted font-mono select-none">
          <span>{formatNPR(totalUsed)} Consumed</span>
          <span>{formatNPR(totalAlloc)} Allocated</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Items list */}
        <div className="xl:col-span-2 space-y-3.5">
          {items.map(m => {
            const pct = (m.used/m.allocated)*100;
            const status = getStatus(m.used, m.allocated);
            return (
              <div
                key={m.id} 
                id={`material-${m.id}`}
                className={`bg-card border transition-all p-5 rounded-2xl group space-y-4 shadow-2xs ${
                  status==='critical'||status==='over'
                    ? 'border-rose-500/20 bg-rose-500/[0.005]'
                    : status==='warning'
                      ? 'border-amber-500/20 bg-amber-500/[0.005]'
                      : 'border-border'
                } ${m.id === highlightId ? 'border-primary shadow-lg shadow-primary/10 z-10 scale-[1.01]' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-8 rounded-full shrink-0" style={{ backgroundColor: m.color }}/>
                    <div>
                      <p className="text-xs font-bold text-foreground">{m.name}</p>
                      <p className="text-[11px] text-foreground-muted mt-0.5 font-medium">{m.category} · {m.unit} @ NPR {(m.rate || 0).toLocaleString()}/{m.unit}</p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full border"
                      style={{ color: STATUS[status], backgroundColor: STATUS[status]+'15', borderColor: `${STATUS[status]}30` }}>
                      {statusLabel[status]}
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-foreground/10 rounded-full overflow-hidden shadow-2xs">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width:`${Math.min(100,pct)}%`, backgroundColor: STATUS[status] }}/>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-1 border-t border-border/40 select-none">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted mb-1">Stock Consumed</p>
                    <p className="text-xs font-bold text-foreground font-mono">{m.used.toLocaleString()} <span className="text-foreground-muted font-semibold text-[10px]">{m.unit}</span></p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted mb-1">Reserve Stock</p>
                    <p className={`text-xs font-bold font-mono ${m.allocated - m.used < 10 ? 'text-rose-500' : 'text-emerald-500'}`}>
                      {(m.allocated - m.used).toLocaleString()} {m.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted mb-1">Total Ordered</p>
                    <p className="text-xs font-bold text-foreground font-mono">{m.allocated.toLocaleString()} {m.unit}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted mb-1">Budget Expensed</p>
                    <p className="text-xs font-bold text-foreground font-mono">{formatNPR(m.used*m.rate)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right analytics widgets */}
        <div className="space-y-6">
          <Card className="p-5 shadow-2xs space-y-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted flex items-center gap-1.5 pb-2.5 border-b border-border">
              <BarChart3 size={12}/> Allocation Visualizer
            </p>
            <div style={{ width: '100%', height: 200 }} className="select-none">
              <ResponsiveContainer width="99%" height={200}>
                <BarChart data={chart} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false}/>
                  <XAxis type="number" tick={{ fill:'var(--color-foreground-muted)', fontSize:9 }} axisLine={false} tickLine={false}/>
                  <YAxis type="category" dataKey="name" tick={{ fill:'var(--color-foreground)', fontSize:9 }} width={65} axisLine={false} tickLine={false}/>
                  <Tooltip contentStyle={{ backgroundColor:'var(--color-card)', border:'1px solid var(--color-border)', borderRadius: '0.75rem', color:'var(--color-foreground)', fontSize:'0.75rem', boxShadow:'0 4px 20px rgba(0,0,0,0.15)' }} cursor={{fill: 'var(--color-overlay)'}}/>
                  <Bar dataKey="Allocated" fill="var(--color-foreground-muted)" opacity={0.15} radius={[0,3,3,0]}/>
                  <Bar dataKey="Used" radius={[0,3,3,0]}>{chart.map((e,i) => <Cell key={i} fill={items[i]?.color||'--color-primary'}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 shadow-2xs space-y-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted flex items-center gap-1.5 pb-2.5 border-b border-border">
              <AlertTriangle size={12}/> Stock Warning Monitor
            </p>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {items.filter(m => getStatus(m.used,m.allocated) !== 'good').map(m => {
                const s = getStatus(m.used,m.allocated);
                return (
                  <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl border"
                    style={{ backgroundColor:STATUS[s]+'10', borderColor: `${STATUS[s]}25` }}>
                    <div className="w-2 h-2 rounded-full shrink-0 animate-ping" style={{ backgroundColor:STATUS[s] }}/>
                    <div className="text-xs">
                      <p className="text-foreground font-bold text-[11px]">{m.name}</p>
                      <p className="font-semibold text-[10px] mt-0.5" style={{ color:STATUS[s] }}>{((m.used/m.allocated)*100).toFixed(0)}% Consumed</p>
                    </div>
                  </div>
                );
              })}
              {items.every(m => getStatus(m.used,m.allocated)==='good') && (
                <div className="flex items-center gap-2 text-emerald-500 text-xs font-semibold py-1">
                  <CheckCircle2 size={13} className="shrink-0"/>
                  <span>All logistics reserves fully optimized and stable.</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
      </>
      )}
    </div>
  );
};

export default MaterialTracker;
