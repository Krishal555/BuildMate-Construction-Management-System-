import React, { useState, useEffect, useCallback } from 'react';
import Skeleton from '../../components/ui/Skeleton.jsx';

const LabourDashboard = () => {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newRate, setNewRate] = useState({ category: 'Skilled', ratePerDay: 0 });
  const [estimate, setEstimate] = useState({ workersNeeded: 0, estimatedDays: 0, category: 'Skilled', total: 0 });

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch('/api/labour/rates', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if(data.success) setRates(data.data);
    } catch(err) { 
      console.error("Failed to fetch rates", err); 
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRates(); }, [fetchRates]);

  const handleAddRate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const res = await fetch('/api/labour/rates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newRate)
      });
      const data = await res.json();
      if (data.success) {
        fetchRates();
      } else {
        alert(data.message || "Failed to add rate");
      }
    } catch(err) { 
      console.error(err); 
      alert("Network error while adding rate");
    }
  };

  const calculateTotal = () => {
    const rateObj = rates.find(r => r.category === estimate.category);
    if(!rateObj) return 0;
    return estimate.workersNeeded * estimate.estimatedDays * rateObj.ratePerDay;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
           <p className="text-primary font-bold tracking-widest text-xs uppercase">Estimation Engine</p>
           <h1 className="text-3xl font-black text-foreground">Labour Configuration</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Admin Rate Board */}
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
           <div className="p-6 border-b border-border bg-foreground/5">
              <h2 className="font-bold text-lg text-foreground">Base Daily Rates (NPR)</h2>
              <p className="text-xs text-foreground-muted">Configure standardized labour pay rates across all projects.</p>
           </div>
           <div className="p-6">
               <div className="space-y-4 mb-6">
                  {loading ? (
                    [1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)
                  ) : (
                    rates.map(r => (
                      <div key={r._id} className="flex justify-between items-center p-4 border border-border rounded-xl bg-foreground/5 hover:border-primary/30 transition-colors">
                        <span className="font-bold text-foreground">{r.category}</span>
                        <span className="text-emerald-500 font-black text-lg bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">NPR {r.ratePerDay} / day</span>
                      </div>
                    ))
                  )}
                  {!loading && rates.length === 0 && <p className="text-foreground-muted italic text-sm">No rates configured yet.</p>}
               </div>

              <form onSubmit={handleAddRate} className="flex gap-2">
                 <select className="border border-border rounded-xl p-3 bg-foreground/5 font-semibold flex-1 outline-none focus:border-primary transition-colors text-foreground" value={newRate.category} onChange={e => setNewRate({...newRate, category: e.target.value})}>
                    <option value="Skilled">Skilled</option>
                    <option value="Semi-Skilled">Semi-Skilled</option>
                    <option value="Unskilled">Unskilled</option>
                 </select>
                 <input type="number" placeholder="Rate (NPR)" required className="border border-border rounded-xl p-3 bg-foreground/5 w-32 font-semibold outline-none focus:border-primary transition-colors text-foreground" value={newRate.ratePerDay} onChange={e => setNewRate({...newRate, ratePerDay: Number(e.target.value)})} />
                 <button className="btn btn-primary px-6 rounded-xl hover:bg-primary/90 transition-colors font-bold tracking-widest uppercase text-xs">Add</button>
              </form>
           </div>
        </div>

        {/* Live Estimator Playground */}
        <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col">
           <div className="p-6 border-b border-border bg-foreground/5">
              <h2 className="font-bold text-lg text-foreground">Quick Estimator Calculator</h2>
              <p className="text-xs text-foreground-muted">Test out manpower cost implications live.</p>
           </div>
           <div className="p-6 flex-1 flex flex-col">
              <div className="space-y-4 flex-1">
                 <div>
                    <label className="text-xs font-bold uppercase text-foreground-muted mb-1 block">Labour Role</label>
                    <select className="w-full border border-border rounded-xl p-3 bg-background" value={estimate.category} onChange={e => setEstimate({...estimate, category: e.target.value})}>
                        <option value="Skilled">Skilled</option>
                        <option value="Semi-Skilled">Semi-Skilled</option>
                        <option value="Unskilled">Unskilled</option>
                    </select>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="text-xs font-bold uppercase text-foreground-muted mb-1 block">Workers Needed</label>
                        <input type="number" className="w-full border border-border rounded-xl p-3 bg-background font-bold text-lg" value={estimate.workersNeeded} onChange={e => setEstimate({...estimate, workersNeeded: Number(e.target.value)})} />
                     </div>
                     <div>
                        <label className="text-xs font-bold uppercase text-foreground-muted mb-1 block">Days Required</label>
                        <input type="number" className="w-full border border-border rounded-xl p-3 bg-background font-bold text-lg" value={estimate.estimatedDays} onChange={e => setEstimate({...estimate, estimatedDays: Number(e.target.value)})} />
                     </div>
                 </div>
              </div>
              <div className="mt-8 bg-foreground rounded-2xl p-6 relative overflow-hidden shadow-2xl flex-1 flex flex-col justify-end">
                 <div className="absolute top-0 right-0 p-4 opacity-5"><h2 className="text-6xl font-black text-background">NPR</h2></div>
                 <p className="text-[10px] font-bold text-background/50 uppercase tracking-widest mb-1 z-10">Total Estimated Cost</p>
                 <p className="text-4xl sm:text-5xl font-black text-emerald-400 z-10 font-mono">NPR {calculateTotal().toLocaleString()}</p>
                 <p className="text-xs text-background/40 mt-3 z-10">Based on current admin daily rates.</p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};
export default LabourDashboard;
