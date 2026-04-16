import React from 'react';
import { X, Clock, Calendar, AlertCircle } from 'lucide-react';

const TimelineModal = ({ estimate, onClose }) => {
  const { phases, totalWeeks, totalMonths } = estimate.timeline;
  const today = new Date();

  const getEndDate = (weeks) => {
    const d = new Date(today);
    d.setDate(d.getDate() + weeks * 7);
    return d.toLocaleDateString('en-NP', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-card border border-border rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-modal">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border shrink-0">
          <div>
            <p className="data-label flex items-center gap-1.5 mb-1"><Clock size={11}/> Construction Timeline</p>
            <h2 className="text-xl font-black text-foreground">Auto-Generated Project Schedule</h2>
            <p className="text-foreground-muted text-xs mt-0.5">Estimated: <span className="text-primary font-bold">{totalWeeks} weeks ({totalMonths} months)</span></p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-foreground-muted hover:text-foreground hover:bg-foreground/5 transition-all">
            <X size={18}/>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: 'Est. Start', value: today.toLocaleDateString('en-NP', { year: 'numeric', month: 'long', day: 'numeric' }), color: 'text-foreground' },
              { label: 'Est. Completion', value: getEndDate(totalWeeks), color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Total Duration', value: `${totalMonths} months`, color: 'text-primary' },
            ].map(s => (
              <div key={s.label} className="card py-3 px-4">
                <p className="data-label mb-0.5">{s.label}</p>
                <p className={`font-bold text-sm ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Gantt */}
          <div className="border border-border rounded-xl overflow-hidden">
            {/* Column headers */}
            <div className="bg-foreground/3 border-b border-border flex">
              <div className="w-64 shrink-0 px-4 py-2.5 text-xs font-black text-foreground-muted uppercase border-r border-border">Phase</div>
              <div className="flex-1 flex overflow-hidden py-2.5">
                {Array.from({ length: Math.min(Math.ceil(totalWeeks/2), 20) }).map((_, i) => (
                  <div key={i} className="border-r border-border/50 text-[10px] text-foreground-muted/50 px-1 text-center"
                    style={{ width: `${(2/Math.min(totalWeeks, 40))*100}%`, minWidth: 28 }}>
                    W{i*2+1}
                  </div>
                ))}
              </div>
            </div>

            {/* Phase rows */}
            {phases.map((phase, i) => (
              <div key={i} className="flex items-center border-b border-border hover:bg-foreground/2 transition-colors group">
                <div className="w-64 shrink-0 px-4 py-3 border-r border-border">
                  <p className="text-sm font-semibold text-foreground truncate">{phase.name}</p>
                  <p className="text-xs text-foreground-muted">{phase.duration} week{phase.duration > 1 ? 's' : ''}</p>
                </div>
                <div className="flex-1 py-3 px-1 relative" style={{ height: 52 }}>
                  <div className="absolute inset-y-2 left-1 right-1 flex items-center">
                    <div
                      className="h-7 rounded-lg flex items-center px-2 overflow-hidden relative"
                      style={{
                        marginLeft: `${(phase.startWeek / Math.min(totalWeeks, 40)) * 100}%`,
                        width: `${(phase.duration / Math.min(totalWeeks, 40)) * 100}%`,
                        backgroundColor: phase.color,
                        minWidth: 8,
                        transition: 'all 0.5s ease',
                      }}
                    >
                      <div className="absolute inset-0 bg-white/10 hover:bg-white/20 transition-colors rounded-lg"/>
                      <span className="relative text-white text-[10px] font-bold truncate">{phase.duration}w</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Phase details grid */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {phases.map((phase, i) => (
              <div key={i} className="card py-3 px-4 flex items-start gap-3">
                <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: phase.color }}/>
                <div>
                  <p className="text-sm font-bold text-foreground">{phase.name}</p>
                  <p className="text-xs text-foreground-muted mt-0.5">{phase.description}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-foreground-muted flex items-center gap-1">
                      <Calendar size={10}/> Week {phase.startWeek+1}–{phase.startWeek+phase.duration}
                    </span>
                    <span className="text-xs font-bold" style={{ color: phase.color }}>{phase.duration}w</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3 mt-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <AlertCircle size={15} className="text-amber-500 shrink-0 mt-0.5"/>
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Timeline estimates are based on standard Nepal construction productivity rates.
              Allow 15–20% buffer for weather delays, material availability, and workforce constraints.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimelineModal;
