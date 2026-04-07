import React, { useState, useEffect, useCallback } from 'react';

const LabourDashboard = () => {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newRate, setNewRate] = useState({ category: 'Skilled', ratePerDay: 0 });
  const [estimate, setEstimate] = useState({ workersNeeded: 0, estimatedDays: 0, category: 'Skilled', total: 0 });

  const fetchRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/labour/rates');
      const data = await res.json();
      if(data.success) setRates(data.data);
    } catch(err) { console.error("Failed to fetch rates", err); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchRates(); }, [fetchRates]);

  const handleAddRate = async (e) => {
    e.preventDefault();
    try {
      await fetch('http://localhost:5000/api/labour/rates', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(newRate)
      });
      fetchRates();
    } catch(err) { console.error(err); }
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
                 {rates.map(r => (
                    <div key={r._id} className="flex justify-between items-center p-4 border border-border rounded-xl bg-background">
                       <span className="font-bold">{r.category}</span>
                       <span className="text-emerald-600 font-black text-lg bg-emerald-50 px-3 py-1 rounded-lg">NPR {r.ratePerDay} / day</span>
                    </div>
                 ))}
                 {rates.length === 0 && <p className="text-foreground-muted italic text-sm">No rates configured yet.</p>}
              </div>

              <form onSubmit={handleAddRate} className="flex gap-2">
                 <select className="border border-border rounded-xl p-2 bg-background flex-1" value={newRate.category} onChange={e => setNewRate({...newRate, category: e.target.value})}>
                    <option value="Skilled">Skilled</option>
                    <option value="Semi-Skilled">Semi-Skilled</option>
                    <option value="Unskilled">Unskilled</option>
                 </select>
                 <input type="number" placeholder="Rate (NPR)" required className="border border-border rounded-xl p-2 bg-background w-32" value={newRate.ratePerDay} onChange={e => setNewRate({...newRate, ratePerDay: Number(e.target.value)})} />
                 <button className="bg-primary text-white font-bold px-4 rounded-xl hover:bg-primary/90 transition-colors">Add</button>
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
              <div className="mt-8 bg-gray-900 text-white rounded-xl p-6 relative overflow-hidden shadow-xl">
                 <div className="absolute top-0 right-0 p-4 opacity-10"><h2 className="text-6xl font-black">NPR</h2></div>
                 <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">Total Estimated Cost</p>
                 <p className="text-4xl font-black text-emerald-400">NPR {calculateTotal().toLocaleString()}</p>
                 <p className="text-xs text-gray-500 mt-2">Based on current admin daily rates.</p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};
export default LabourDashboard;
