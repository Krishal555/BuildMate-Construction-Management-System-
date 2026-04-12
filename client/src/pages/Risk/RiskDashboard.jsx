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
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/risks`, {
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
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/risks`, {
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
      const res = await fetch(`http://localhost:5000/api/projects/${projectId}/risks/${riskId}`, {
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
    if (score >= 15) return 'bg-rose-500'; // High priority
    if (score >= 8) return 'bg-amber-400'; // Medium priority
    return 'bg-emerald-400'; // Low priority
  };

  return (
    <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
      <div className="flex justify-between items-center mb-6">
        <div>
           <p className="text-primary font-bold tracking-widest text-xs uppercase">Project Dashboard</p>
           <h1 className="text-3xl font-black text-foreground">Risk Analysis</h1>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Risk Form */}
        <div className="bg-card border border-border p-6 rounded-2xl shadow-sm animate-in fade-in slide-in-from-left-6 duration-700 delay-300 fill-mode-both">
           <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><FaPlus className="text-primary"/> Log New Risk</h2>
           <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input required type="text" placeholder="Risk Title" className="border border-border p-3 rounded-xl bg-background" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <div className="grid grid-cols-3 gap-4">
                 <select className="border border-border p-3 rounded-xl bg-background" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                    <option value="Operational">Operational</option>
                    <option value="Financial">Financial</option>
                    <option value="Safety">Safety</option>
                    <option value="Environmental">Environmental</option>
                 </select>
                 <select className="border border-border p-3 rounded-xl bg-background" value={formData.impact} onChange={e => setFormData({...formData, impact: Number(e.target.value)})}>
                    <option value={1}>Impact: 1 (Low)</option>
                    <option value={2}>Impact: 2</option>
                    <option value={3}>Impact: 3 (Med)</option>
                    <option value={4}>Impact: 4</option>
                    <option value={5}>Impact: 5 (High)</option>
                 </select>
                 <select className="border border-border p-3 rounded-xl bg-background" value={formData.probability} onChange={e => setFormData({...formData, probability: Number(e.target.value)})}>
                    <option value={1}>Prob: 1 (Rare)</option>
                    <option value={2}>Prob: 2</option>
                    <option value={3}>Prob: 3 (Possible)</option>
                    <option value={4}>Prob: 4</option>
                    <option value={5}>Prob: 5 (Certain)</option>
                 </select>
              </div>
              <textarea placeholder="Recommended Mitigation Strategy..." className="border border-border p-3 rounded-xl bg-background min-h-[100px]" value={formData.mitigationStrategy} onChange={e => setFormData({...formData, mitigationStrategy: e.target.value})} />
              <button disabled={loading} type="submit" className="bg-primary hover:bg-primary/90 text-white font-bold p-3 rounded-xl transition-all shadow-md active:scale-95">Save Risk Profile</button>
           </form>
        </div>

        {/* Heatmap Widget */}
        <div className="bg-card border border-border p-6 rounded-2xl shadow-sm flex flex-col animate-in fade-in slide-in-from-right-6 duration-700 delay-500 fill-mode-both">
           <h2 className="text-lg font-bold mb-4 flex items-center gap-2">Probability / Impact Matrix</h2>
           <div className="grid grid-cols-5 gap-1 flex-1 bg-border/20 p-2 rounded-xl">
             {/* Render 5x5 inverted mathematically */}
             {[5,4,3,2,1].map(prob => (
                [1,2,3,4,5].map(imp => {
                   const cellRisks = risks.filter(r => r.probability === prob && r.impact === imp);
                   return (
                     <div key={`${prob}-${imp}`} className={`flex items-center justify-center rounded-md font-bold text-white shadow-inner relative group ${getHeatmapColor(prob, imp)}`}>
                        {cellRisks.length > 0 && <span className="absolute -top-1 -right-1 bg-white text-black text-xs h-5 w-5 rounded-full flex items-center justify-center shadow-lg border border-border">{cellRisks.length}</span>}
                     </div>
                   );
                })
             ))}
           </div>
           <div className="flex justify-between mt-2 text-xs text-foreground-muted font-semibold px-2">
             <span>Impact (Low → High)</span> <span className="rotate-90 origin-right translate-y-[-100px]">Prob (High → Low)</span>
           </div>
        </div>
      </div>

      {/* Risk List */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-[700ms] fill-mode-both">
         <table className="w-full text-left border-collapse">
            <thead>
               <tr className="bg-foreground/5 text-foreground-muted text-xs uppercase tracking-wider">
                  <th className="p-4 font-bold">Risk Name</th>
                  <th className="p-4 font-bold">Category</th>
                  <th className="p-4 font-bold">Score</th>
                  <th className="p-4 font-bold">Mitigation</th>
                  <th className="p-4 font-bold text-center">Status</th>
               </tr>
            </thead>
            <tbody>
              {risks.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-foreground-muted">No risks defined yet.</td></tr> : risks.map(risk => (
                 <tr key={risk._id} className="border-t border-border hover:bg-foreground/5 transition-colors">
                    <td className="p-4 font-semibold text-foreground flex items-center gap-2"><FaExclamationTriangle className={risk.status === 'Open' ? 'text-rose-500' : 'text-emerald-500'}/> {risk.name}</td>
                    <td className="p-4 text-sm text-foreground-muted">{risk.category}</td>
                    <td className="p-4"><span className={`px-2 py-1 rounded text-xs font-bold text-white ${getHeatmapColor(risk.probability, risk.impact)}`}>{risk.score || (risk.probability * risk.impact)}</span></td>
                    <td className="p-4 text-sm text-foreground-muted">{risk.mitigationStrategy || '-'}</td>
                    <td className="p-4 text-center">
                       {risk.status === 'Open' ? (
                          <button onClick={() => markMitigated(risk._id)} className="bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold py-1 px-3 rounded shadow active:scale-95 transition-all">Mark Mitigated</button>
                       ) : (
                          <span className="text-emerald-600 font-bold text-sm inline-flex items-center gap-1"><FaCheck/> Resolved</span>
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
