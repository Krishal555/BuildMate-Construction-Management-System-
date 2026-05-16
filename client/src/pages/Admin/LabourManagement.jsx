import React, { useState, useEffect, useCallback } from 'react';
import Skeleton from '../../components/ui/Skeleton.jsx';
import * as adminService from '../../services/adminService.js';
import { Hammer, Calculator, TrendingUp, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';

const LabourManagement = () => {
  const { addToast } = useToast();
  const token = localStorage.getItem("token");
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newRate, setNewRate] = useState({ category: 'Skilled', ratePerDay: 0 });
  const [estimate, setEstimate] = useState({ workersNeeded: 0, estimatedDays: 0, category: 'Skilled', total: 0 });

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getLabourRates(token);
      if(data.success) setRates(data.data);
    } catch(err) { 
      addToast("Failed to fetch rates", "error");
    } finally {
      setLoading(false);
    }
  }, [token, addToast]);

  useEffect(() => { fetchRates(); }, [fetchRates]);

  const handleAddRate = async (e) => {
    e.preventDefault();
    try {
      const data = await adminService.addLabourRate(token, newRate);
      if (data.success) {
        addToast("Rate added successfully", "success");
        fetchRates();
      } else {
        addToast(data.message || "Failed to add rate", "error");
      }
    } catch(err) { 
      addToast("Network error while adding rate", "error");
    }
  };

  const calculateTotal = () => {
    const rateObj = rates.find(r => r.category === estimate.category);
    if(!rateObj) return 0;
    return estimate.workersNeeded * estimate.estimatedDays * rateObj.ratePerDay;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-fade-in space-y-8">
      <div className="flex justify-between items-center">
        <div>
           <p className="text-primary font-black tracking-widest text-[10px] uppercase mb-1 flex items-center gap-1.5"><Hammer size={12} /> Estimation Engine</p>
           <h1 className="text-3xl font-black text-foreground">Labour Configuration</h1>
           <p className="text-foreground-muted mt-1 text-sm">Standardize labour pay rates and estimate project manpower costs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Admin Rate Board */}
        <div className="card overflow-hidden">
           <div className="p-5 border-b border-border bg-foreground/[0.02]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-foreground">Base Daily Rates (NPR)</h2>
                  <p className="text-[11px] text-foreground-muted">System-wide standardization</p>
                </div>
                <TrendingUp size={16} className="text-primary" />
              </div>
           </div>
           <div className="p-6">
               <div className="space-y-3 mb-8">
                  {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="h-16 bg-foreground/5 rounded-xl animate-pulse" />)
                  ) : (
                    rates.map(r => (
                      <div key={r._id} className="flex justify-between items-center p-4 border border-border rounded-xl bg-foreground/[0.02] hover:border-primary/30 transition-all">
                        <span className="font-bold text-foreground">{r.category}</span>
                        <span className="text-emerald-400 font-black text-lg bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">NPR {r.ratePerDay} <span className="text-[10px] text-emerald-500/60 font-medium">/ day</span></span>
                      </div>
                    ))
                  )}
                  {!loading && rates.length === 0 && <p className="text-foreground-muted italic text-sm text-center py-4">No rates configured yet.</p>}
               </div>

              <form onSubmit={handleAddRate} className="flex gap-2">
                 <select className="flex-1 px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm font-semibold focus:outline-none focus:border-primary/50 transition-colors" value={newRate.category} onChange={e => setNewRate({...newRate, category: e.target.value})}>
                    <option value="Skilled">Skilled</option>
                    <option value="Semi-Skilled">Semi-Skilled</option>
                    <option value="Unskilled">Unskilled</option>
                 </select>
                 <input type="number" placeholder="Rate (NPR)" required className="w-32 px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm font-semibold focus:outline-none focus:border-primary/50 transition-colors" value={newRate.ratePerDay} onChange={e => setNewRate({...newRate, ratePerDay: Number(e.target.value)})} />
                 <button className="btn btn-primary px-5 rounded-xl flex items-center gap-2"><Plus size={15} /> Add</button>
              </form>
           </div>
        </div>

        {/* Live Estimator Playground */}
        <div className="card overflow-hidden flex flex-col">
           <div className="p-5 border-b border-border bg-foreground/[0.02]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-foreground">Quick Estimator Calculator</h2>
                  <p className="text-[11px] text-foreground-muted">Live manpower cost projections</p>
                </div>
                <Calculator size={16} className="text-primary" />
              </div>
           </div>
           <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-5 flex-1">
                 <div>
                    <label className="text-[10px] font-black uppercase text-foreground-muted tracking-widest mb-2 block">Labour Category</label>
                    <select className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-sm focus:outline-none focus:border-primary/50" value={estimate.category} onChange={e => setEstimate({...estimate, category: e.target.value})}>
                        <option value="Skilled">Skilled</option>
                        <option value="Semi-Skilled">Semi-Skilled</option>
                        <option value="Unskilled">Unskilled</option>
                    </select>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="text-[10px] font-black uppercase text-foreground-muted tracking-widest mb-2 block">Workers Needed</label>
                        <input type="number" className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-lg font-black" value={estimate.workersNeeded} onChange={e => setEstimate({...estimate, workersNeeded: Number(e.target.value)})} />
                     </div>
                     <div>
                        <label className="text-[10px] font-black uppercase text-foreground-muted tracking-widest mb-2 block">Days Required</label>
                        <input type="number" className="w-full px-4 py-3 bg-foreground/[0.03] border border-border rounded-xl text-foreground text-lg font-black" value={estimate.estimatedDays} onChange={e => setEstimate({...estimate, estimatedDays: Number(e.target.value)})} />
                     </div>
                 </div>
              </div>
              <div className="mt-8 bg-foreground rounded-2xl p-6 relative overflow-hidden shadow-2xl flex-1 flex flex-col justify-center min-h-[140px]">
                 <div className="absolute top-0 right-0 p-4 opacity-5"><h2 className="text-6xl font-black text-background">NPR</h2></div>
                 <p className="text-[10px] font-black text-background/50 uppercase tracking-[0.2em] mb-1 z-10">Total Estimated Cost</p>
                 <p className="text-4xl sm:text-5xl font-black text-emerald-400 z-10 font-mono">NPR {calculateTotal().toLocaleString()}</p>
                 <p className="text-[11px] text-background/40 mt-3 z-10 font-medium">Calculation based on verified platform rates.</p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};
export default LabourManagement;
