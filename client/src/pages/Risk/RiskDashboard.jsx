import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaExclamationTriangle, FaPlus, FaSpinner, FaCheck } from 'react-icons/fa';

const RiskDashboard = () => {
  const { id: projectId } = useParams();
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: 'Operational', probability: 1, impact: 1, mitigationStrategy: '' });

  const fetchRisks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/risks`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const result = await res.json();
      if(result.success) setRisks(result.data);
    } catch (error) { console.error("Failed to fetch risks", error); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchRisks(); }, [fetchRisks]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/projects/${projectId}/risks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      if(res.ok) {
        setFormData({ name: '', category: 'Operational', probability: 1, impact: 1, mitigationStrategy: '' });
        fetchRisks();
      }
    } catch(err) { console.error("Failed to add risk", err); }
  };

  const markMitigated = async (riskId) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/risks/${riskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: 'Mitigated' })
      });
      if(res.ok) fetchRisks();
    } catch(err) { console.error(err); }
  };

  const getHeatmapColor = (prob, imp) => {
    const score = prob * imp;
    if (score >= 15) return 'bg-rose-500/90 border border-rose-600/50 text-white'; // High priority
    if (score >= 8) return 'bg-amber-500/90 border border-amber-600/50 text-white'; // Medium priority
    return 'bg-emerald-500/80 border border-emerald-600/50 text-white'; // Low priority
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
      <div className="flex justify-between items-center mb-6">
        <div>
           <p className="text-primary font-semibold tracking-wider text-[11px] uppercase mb-1">Project Dashboard</p>
           <h1 className="text-2xl font-bold text-foreground tracking-tight">Risk Analysis</h1>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Risk Form */}
        <div className="bg-card border border-border/60 p-6 rounded-2xl shadow-sm animate-in fade-in slide-in-from-left-6 duration-700 delay-300 fill-mode-both">
           <h2 className="text-lg font-bold mb-5 flex items-center gap-2"><FaPlus className="text-primary opacity-80"/> Log New Risk</h2>
           <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input required type="text" placeholder="Risk Title" className="w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <select className="w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                    <option value="Operational">Operational</option>
                    <option value="Financial">Financial</option>
                    <option value="Safety">Safety</option>
                    <option value="Environmental">Environmental</option>
                 </select>
                 <select className="w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={formData.impact} onChange={e => setFormData({...formData, impact: Number(e.target.value)})}>
                    <option value={1}>Impact: 1 (Low)</option>
                    <option value={2}>Impact: 2</option>
                    <option value={3}>Impact: 3 (Med)</option>
                    <option value={4}>Impact: 4</option>
                    <option value={5}>Impact: 5 (High)</option>
                 </select>
                 <select className="w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm" value={formData.probability} onChange={e => setFormData({...formData, probability: Number(e.target.value)})}>
                    <option value={1}>Prob: 1 (Rare)</option>
                    <option value={2}>Prob: 2</option>
                    <option value={3}>Prob: 3 (Possible)</option>
                    <option value={4}>Prob: 4</option>
                    <option value={5}>Prob: 5 (Certain)</option>
                 </select>
              </div>
              <textarea placeholder="Recommended Mitigation Strategy..." className="w-full px-3.5 py-2.5 bg-card border border-border/60 rounded-xl text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all shadow-sm min-h-[100px]" value={formData.mitigationStrategy} onChange={e => setFormData({...formData, mitigationStrategy: e.target.value})} />
              <button disabled={loading} type="submit" className="w-full py-3 bg-primary text-foreground rounded-xl font-semibold text-sm shadow-md hover:opacity-90 disabled:opacity-50 transition-all mt-1">Save Risk Profile</button>
           </form>
        </div>

        {/* Heatmap Widget */}
        <div className="bg-card border border-border/60 p-6 rounded-2xl shadow-sm flex flex-col animate-in fade-in slide-in-from-right-6 duration-700 delay-500 fill-mode-both">
           <h2 className="text-lg font-bold mb-6 flex items-center gap-2">Probability / Impact Matrix</h2>
           <div className="flex flex-1 gap-2">
             <div className="flex flex-col justify-center items-center text-[10px] font-semibold text-foreground-muted uppercase tracking-widest w-6 shrink-0 relative">
                 <span className="-rotate-90 absolute whitespace-nowrap">Probability (High → Low)</span>
             </div>
             <div className="grid grid-cols-5 gap-1.5 flex-1 bg-foreground/[0.015] border border-border/40 p-2 rounded-xl">
               {/* Render 5x5 inverted mathematically */}
               {[5,4,3,2,1].map(prob => (
                  [1,2,3,4,5].map(imp => {
                     const cellRisks = risks.filter(r => r.probability === prob && r.impact === imp);
                     return (
                       <div key={`${prob}-${imp}`} title={`Prob: ${prob}, Impact: ${imp}`} className={`flex items-center justify-center rounded-lg shadow-sm relative group cursor-pointer hover:opacity-80 transition-opacity min-h-[50px] ${getHeatmapColor(prob, imp)}`}>
                          {cellRisks.length > 0 && <span className="absolute -top-1.5 -right-1.5 bg-foreground text-background text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center shadow-lg border-2 border-card">{cellRisks.length}</span>}
                       </div>
                     );
                  })
               ))}
             </div>
           </div>
           <div className="flex justify-center mt-4 text-[10px] text-foreground-muted font-semibold uppercase tracking-widest pl-8">
             <span>Impact (Low → High)</span>
           </div>
        </div>
      </div>

      {/* Risk List */}
      <div className="bg-card border border-border/60 rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-[700ms] fill-mode-both">
         <table className="w-full text-left border-collapse">
            <thead>
               <tr className="bg-foreground/[0.015] border-b border-border/50 text-foreground-muted text-[11px] font-semibold uppercase tracking-wider">
                  <th className="px-5 py-4">Risk Name</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Score</th>
                  <th className="px-5 py-4">Mitigation</th>
                  <th className="px-5 py-4 text-center">Status</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {risks.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-sm font-medium text-foreground-muted">No risks defined yet.</td></tr> : risks.map(risk => (
                 <tr key={risk._id} className="hover:bg-foreground/[0.01] transition-colors group">
                    <td className="px-5 py-4 font-semibold text-sm text-foreground flex items-center gap-2.5">
                       <FaExclamationTriangle className={risk.status === 'Open' ? 'text-rose-500' : 'text-emerald-500'} size={14}/> 
                       {risk.name}
                    </td>
                    <td className="px-5 py-4 text-sm text-foreground-muted font-medium">{risk.category}</td>
                    <td className="px-5 py-4"><span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tracking-wide ${getHeatmapColor(risk.probability, risk.impact)}`}>{risk.score || (risk.probability * risk.impact)}</span></td>
                    <td className="px-5 py-4 text-sm text-foreground-muted font-medium max-w-xs truncate" title={risk.mitigationStrategy}>{risk.mitigationStrategy || '-'}</td>
                    <td className="px-5 py-4 text-center">
                       {risk.status === 'Open' ? (
                          <button onClick={() => markMitigated(risk._id)} className="bg-card border border-emerald-500/30 hover:bg-emerald-500 hover:text-white text-emerald-600 text-[11px] font-semibold py-1.5 px-3 rounded-md shadow-sm transition-all">Mark Mitigated</button>
                       ) : (
                          <span className="text-emerald-500 font-semibold text-xs inline-flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20"><FaCheck size={10}/> Resolved</span>
                       )}
                    </td>
                 </tr>
              ))}
            </tbody>
         </table>
      </div>
    </div>
  );
};
export default RiskDashboard;
