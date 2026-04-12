import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaFire, FaCalendarAlt, FaCircle } from 'react-icons/fa';

const ActivityHeatmap = () => {
    const { id: projectId } = useParams();
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchHeatmap = useCallback(async () => {
        try {
            const res = await fetch(`http://localhost:5000/api/projects/${projectId}/heatmap`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const result = await res.json();
            if (result.success) {
                setActivities(result.data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        fetchHeatmap();
    }, [fetchHeatmap]);

    // Generate grid for last 365 days
    const generateGrid = () => {
        const grid = [];
        const today = new Date();
        for (let i = 365; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            const activity = activities.find(a => a.date === dateStr);
            grid.push({
                date: dateStr,
                count: activity ? activity.count : 0
            });
        }
        return grid;
    };

    const getColor = (count) => {
        if (count === 0) return 'bg-foreground/5';
        if (count < 3) return 'bg-emerald-900/40 text-emerald-100';
        if (count < 6) return 'bg-emerald-700/60 text-emerald-50';
        if (count < 10) return 'bg-emerald-500/80 text-white shadow-lg shadow-emerald-500/20';
        return 'bg-emerald-400 text-black shadow-lg shadow-emerald-400/40 font-bold';
    };

    const gridData = generateGrid();

    if (loading) {
        return (
            <div className="p-6 max-w-7xl mx-auto w-full animate-pulse">
                <div className="h-20 bg-foreground/5 rounded-2xl mb-8"></div>
                <div className="h-64 bg-foreground/5 rounded-3xl mb-8"></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[1,2,3].map(i => <div key={i} className="h-24 bg-foreground/5 rounded-2xl"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both" style={{ fontFamily: "'Inter', sans-serif" }}>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-border pb-4 gap-4">
                <div>
                    <p className="text-primary font-bold tracking-widest text-[10px] uppercase mb-1 flex items-center gap-2">
                        <span className="flex h-2 w-2 rounded-full bg-orange-500 animate-ping"></span>
                        Project Pulse • Realtime
                    </p>
                    <h1 className="text-3xl font-black text-foreground tracking-tight">Activity Engagement Board</h1>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted bg-foreground/5 px-4 py-2 rounded-xl border border-border">
                    <span>Low</span>
                    <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map(i => (
                            <div key={i} className={`w-3 h-3 rounded-sm ${getColor(i === 0 ? 0 : i * 3)}`}></div>
                        ))}
                    </div>
                    <span>High</span>
                </div>
            </div>

            <div className="bg-card border border-border p-8 rounded-3xl shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none transition-transform duration-1000 group-hover:scale-110 group-hover:rotate-6">
                    <FaCalendarAlt size={160} />
                </div>

                <div className="relative z-10">
                    <div className="overflow-x-auto pb-4 no-scrollbar">
                        <div className="flex flex-col gap-1.5 min-w-max">
                            {/* Grouping by weeks (approx 52 weeks) */}
                            <div className="flex gap-1.5">
                                {gridData.map((item, i) => (
                                    <div
                                        key={i}
                                        title={`${item.date}: ${item.count} activities`}
                                        className={`w-3.5 h-3.5 rounded-sm transition-all duration-300 hover:scale-[2] hover:z-20 cursor-pointer shadow-sm hover:shadow-xl ${getColor(item.count)}`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="md:hidden flex justify-center mt-2 mb-4">
                        <div className="text-[8px] font-black uppercase text-foreground-muted bg-foreground/5 px-2 py-1 rounded-full animate-pulse border border-border">
                            ← Swipe to view history →
                        </div>
                    </div>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-foreground/5 p-6 rounded-2xl border border-border/50 hover:border-primary/20 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 group-hover/card:text-primary transition-colors">Total Logs (YTD)</p>
                            <p className="text-3xl font-black text-foreground">{activities.reduce((acc, curr) => acc + curr.count, 0)}</p>
                        </div>
                        <div className="bg-foreground/5 p-6 rounded-2xl border border-border/50 hover:border-primary/20 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 group-hover/card:text-primary transition-colors">Peak Activity</p>
                            <p className="text-3xl font-black text-primary">{activities.length > 0 ? Math.max(...activities.map(a => a.count)) : 0}</p>
                        </div>
                        <div className="bg-foreground/5 p-6 rounded-2xl border border-border/50 hover:border-primary/20 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-700 fill-mode-both">
                            <p className="text-[10px] font-black text-foreground-muted uppercase tracking-widest mb-1 group-hover/card:text-primary transition-colors">Active Days</p>
                            <p className="text-3xl font-black text-emerald-500">{activities.filter(a => a.count > 0).length}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="card p-8 bg-card border-border animate-in fade-in slide-in-from-left-6 duration-1000 delay-[900ms] fill-mode-both">
                    <h2 className="text-xl font-black mb-6 flex items-center gap-3 uppercase tracking-wider">
                        <FaCircle className="text-primary text-[10px]" /> What tracks here?
                    </h2>
                    <ul className="space-y-4">
                        <li className="flex items-start gap-4">
                            <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                            <div>
                                <p className="font-bold text-foreground">Purchase Requests</p>
                                <p className="text-sm text-foreground-muted">Every procurement step registered by your team.</p>
                            </div>
                        </li>
                        <li className="flex items-start gap-4">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2"></div>
                            <div>
                                <p className="font-bold text-foreground">Daily Material Logs</p>
                                <p className="text-sm text-foreground-muted">Site updates regarding material arrival and usage.</p>
                            </div>
                        </li>
                    </ul>
                </section>

                <section className="card p-8 bg-gradient-to-br from-primary/10 to-transparent border-primary/20 animate-in fade-in slide-in-from-right-6 duration-1000 delay-[1000ms] fill-mode-both">
                    <h2 className="text-xl font-black mb-4 uppercase tracking-wider">Usage Advice</h2>
                    <p className="text-foreground-muted leading-relaxed italic">
                        "High density areas indicate active procurement and site management phases. Gaps may indicate periods between project milestones or delays in logging."
                    </p>
                    <div className="mt-6 flex items-center gap-4">
                         <div className="flex -space-x-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-10 h-10 rounded-full bg-foreground/10 border-2 border-background flex items-center justify-center font-black text-[10px] text-foreground-muted">
                                    {String.fromCharCode(64 + i)}
                                </div>
                            ))}
                         </div>
                         <p className="text-[10px] font-bold text-foreground-muted uppercase tracking-widest leading-tight">Shared across<br/>Stakeholders</p>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default ActivityHeatmap;
