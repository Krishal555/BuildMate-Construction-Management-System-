import React from 'react';
import { format } from 'date-fns';
import { FaCheckCircle, FaExclamationCircle, FaPlayCircle, FaLock } from 'react-icons/fa';

const GanttTable = ({ tasks, onSelectTask }) => {
  return (
    <div className="flex flex-col bg-card h-full select-none">
      <div className="flex border-b border-border/50 bg-foreground/[0.02] sticky top-0 z-20">
        <div className="w-12 shrink-0 border-r border-border/50 h-18 flex items-center justify-center text-[11px] font-semibold text-foreground-muted">#</div>
        <div className="flex-1 min-w-[200px] border-r border-border/50 h-18 flex items-center px-4 text-[11px] font-semibold tracking-wide text-foreground-muted">Description of Work</div>
        <div className="w-24 shrink-0 border-r border-border/50 h-18 flex items-center justify-center text-[11px] font-semibold text-foreground-muted">Progress</div>
        <div className="w-32 shrink-0 h-18 flex items-center justify-center text-[11px] font-semibold text-foreground-muted">Governance</div>
      </div>
      
      <div className="flex-1 divide-y divide-border/40">
        {tasks.map((task, i) => (
          <div 
            key={task.id || i} 
            onClick={() => onSelectTask(task)}
            className="flex hover:bg-primary/[0.03] transition-colors group cursor-pointer h-[56px] items-center"
          >
            <div className="w-12 shrink-0 h-full border-r border-border/40 flex items-center justify-center text-xs font-medium text-foreground-muted group-hover:text-primary transition-colors">
              {i + 1}
            </div>
            
            <div className="flex-1 min-w-[200px] h-full border-r border-border/40 flex items-center px-4 gap-3">
              <div className={`w-2 h-2 rounded-full shrink-0 ${task.isCritical ? 'bg-rose-500 shadow-sm' : 'bg-primary'}`} />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors leading-tight">{task.name}</span>
                <span className="text-[11px] font-medium text-foreground-muted mt-0.5 tracking-wide">
                  {new Date(task.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} — {new Date(task.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                </span>
              </div>
            </div>

            <div className="w-24 shrink-0 h-full border-r border-border/40 flex items-center justify-center px-4">
              <div className="w-full space-y-1.5">
                <div className="flex justify-between text-[11px] font-medium text-foreground-muted">
                  <span>{task.progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-foreground/5 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-500 ${task.progress === 100 ? 'bg-emerald-500' : 'bg-primary'}`} style={{ width: `${task.progress}%` }} />
                </div>
              </div>
            </div>

            <div className="w-32 shrink-0 h-full flex items-center justify-center gap-2 px-2">
              {task.status === 'Completed' ? (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <FaCheckCircle size={10}/>
                  <span className="text-[10px] font-medium">Final</span>
                </div>
              ) : task.isCritical ? (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-rose-500/10 text-rose-600 border border-rose-500/20">
                  <FaExclamationCircle size={10}/>
                  <span className="text-[10px] font-medium">Critical</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                  <FaPlayCircle size={10}/>
                  <span className="text-[10px] font-medium">Active</span>
                </div>
              )}
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-foreground-muted opacity-60">
            <div className="w-10 h-10 rounded-full bg-card border border-border/50 flex items-center justify-center shadow-sm mb-3">
              <FaLock size={16} />
            </div>
            <p className="text-sm font-medium">No active work items</p>
          </div>
        )}
      </div>
    </div>
  );
};

const StatusBadge = ({ status, task }) => {
  const isDelayed = new Date(task.endDate) < new Date() && task.progress < 100;
  const s = isDelayed ? 'Delayed' : (status || (task.progress === 100 ? 'Completed' : 'In Progress'));

  const colors = {
    'Completed': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    'In Progress': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    'Pending': 'bg-foreground/5 text-foreground-muted border-border',
    'Delayed': 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    'At Risk': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  };

  return (
    <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded border ${colors[s] || colors['Pending']}`}>
      {s}
    </span>
  );
};

export default GanttTable;
