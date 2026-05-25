import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FaFire, FaCalendarAlt, FaCircle } from 'react-icons/fa';

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const BACKEND_HOST = BACKEND_URL.replace(/\/+$|^$/, "");

const ActivityHeatmap = () => {
    const { id: projectId } = useParams();
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchHeatmap = useCallback(async () => {
        try {
            const res = await fetch(`${BACKEND_HOST || ""}/api/projects/${projectId}/heatmap`, {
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
        if (count === 0) return 'bg-foreground/[0.03] border border-border/40';
        if (count < 3) return 'bg-emerald-500/20 border border-emerald-500/20';
        if (count < 6) return 'bg-emerald-500/50 border border-emerald-500/30';
        if (count < 10) return 'bg-emerald-500/80 border border-emerald-500/50';
        return 'bg-emerald-500 border border-emerald-600 shadow-[0_0_8px_rgba(16,185,129,0.4)]';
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
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-border/50 pb-5 gap-4">
                <div>
                    <p className="text-primary font-semibold tracking-wider text-[11px] uppercase mb-1 flex items-center gap-2">
                        <span className="flex h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                        Project Pulse • Realtime
                    </p>
                    <h1 className="text-2xl font-bold text-foreground tracking-tight">Activity Engagement Board</h1>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium text-foreground-muted bg-card px-4 py-2 rounded-xl border border-border/60 shadow-sm">
                    <span>Less</span>
                    <div className="flex gap-1.5">
                        {[0, 1, 2, 3, 4].map(i => (
                            <div key={i} className={`w-3 h-3 rounded-[3px] ${getColor(i === 0 ? 0 : i * 3)}`}></div>
                        ))}
                    </div>
                    <span>More</span>
                </div>
            </div>

            <div className="bg-card border border-border/60 p-8 rounded-2xl shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-[0.02] pointer-events-none transition-transform duration-1000 group-hover:scale-110 group-hover:rotate-6">
                    <FaCalendarAlt size={160} />
                </div>

                <div className="relative z-10">
                    <div className="overflow-x-auto pb-4 custom-scrollbar">
                        <div className="min-w-max pr-4">
                            {/* Grouping by weeks using grid-flow-col */}
                            <div className="grid grid-rows-7 grid-flow-col gap-1.5">
                                {gridData.map((item, i) => (
                                    <div
                                        key={i}
                                        title={`${item.date}: ${item.count} activities`}
                                        className={`w-[13px] h-[13px] rounded-[3px] transition-all duration-200 hover:scale-[1.3] hover:z-20 cursor-pointer ${getColor(item.count)}`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="md:hidden flex justify-center mt-2 mb-4">
                        <div className="text-[10px] font-medium text-foreground-muted bg-foreground/5 px-3 py-1.5 rounded-full animate-pulse border border-border/50">
                            ← Swipe to view history →
                        </div>
                    </div>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-card p-6 rounded-xl border border-border/60 hover:border-primary/30 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both shadow-sm">
                            <p className="text-[11px] font-semibold text-foreground-muted uppercase tracking-wider mb-2 group-hover/card:text-primary transition-colors">Total Logs (YTD)</p>
                            <p className="text-3xl font-bold text-foreground">{activities.reduce((acc, curr) => acc + curr.count, 0)}</p>
                        </div>
                        <div className="bg-card p-6 rounded-xl border border-border/60 hover:border-primary/30 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both shadow-sm">
                            <p className="text-[11px] font-semibold text-foreground-muted uppercase tracking-wider mb-2 group-hover/card:text-primary transition-colors">Peak Activity</p>
                            <p className="text-3xl font-bold text-primary">{activities.length > 0 ? Math.max(...activities.map(a => a.count)) : 0}</p>
                        </div>
                        <div className="bg-card p-6 rounded-xl border border-border/60 hover:border-primary/30 transition-all duration-300 group/card animate-in fade-in slide-in-from-bottom-4 duration-700 delay-700 fill-mode-both shadow-sm">
                            <p className="text-[11px] font-semibold text-foreground-muted uppercase tracking-wider mb-2 group-hover/card:text-primary transition-colors">Active Days</p>
                            <p className="text-3xl font-bold text-emerald-500">{activities.filter(a => a.count > 0).length}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                <section className="card p-8 bg-card border-border/60 shadow-sm rounded-2xl animate-in fade-in slide-in-from-left-6 duration-1000 delay-[900ms] fill-mode-both">
                    <h2 className="text-lg font-bold mb-6 flex items-center gap-3">
                        <FaCircle className="text-primary text-[10px]" /> What tracks here?
                    </h2>
                    <ul className="space-y-4">
                        <li className="flex items-start gap-4">
                            <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                            <div>
                                <p className="font-semibold text-foreground">Purchase Requests</p>
                                <p className="text-sm text-foreground-muted">Every procurement step registered by your team.</p>
                            </div>
                        </li>
                        <li className="flex items-start gap-4">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2"></div>
                            <div>
                                <p className="font-semibold text-foreground">Daily Material Logs</p>
                                <p className="text-sm text-foreground-muted">Site updates regarding material arrival and usage.</p>
                            </div>
                        </li>
                    </ul>
                </section>

                <section className="card p-8 bg-gradient-to-br from-primary/[0.03] to-transparent border border-primary/20 shadow-sm rounded-2xl animate-in fade-in slide-in-from-right-6 duration-1000 delay-[1000ms] fill-mode-both">
                    <h2 className="text-lg font-bold mb-4">Usage Advice</h2>
                    <p className="text-foreground-muted text-sm leading-relaxed italic">
                        "High density areas indicate active procurement and site management phases. Gaps may indicate periods between project milestones or delays in logging."
                    </p>
                    <div className="mt-8 flex items-center gap-4">
                         <div className="flex -space-x-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-10 h-10 rounded-full bg-card border-2 border-border/50 flex items-center justify-center font-bold text-xs text-foreground-muted shadow-sm">
                                    {String.fromCharCode(64 + i)}
                                </div>
                            ))}
                         </div>
                         <p className="text-[11px] font-semibold text-foreground-muted uppercase tracking-wider leading-tight">Shared across<br/>Stakeholders</p>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default ActivityHeatmap;
