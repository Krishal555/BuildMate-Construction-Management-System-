import React from 'react';
import { format } from 'date-fns';

const GanttTable = ({ tasks, onSelectTask }) => {
  return (
    <div className="w-full">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-card border-b border-border">
        <div className="flex items-center h-[var(--gantt-header-height)]">
          <div className="flex-1 px-6 text-[10px] font-black uppercase text-left tracking-widest text-foreground-muted">Task Name</div>
          <div className="w-24 px-4 text-[10px] font-black uppercase text-center tracking-widest text-foreground-muted">Start</div>
          <div className="w-24 px-4 text-[10px] font-black uppercase text-center tracking-widest text-foreground-muted">End</div>
          <div className="w-20 px-4 text-[10px] font-black uppercase text-center tracking-widest text-foreground-muted">Prog</div>
          <div className="w-24 px-4 text-[10px] font-black uppercase text-center tracking-widest text-foreground-muted">Status</div>
        </div>
      </div>
      {/* Body */}
      <div className="flex flex-col">
        {tasks.map((task, index) => (
          <div
            key={task.id || index}
            onClick={() => onSelectTask(task)}

            className={`flex items-center h-[var(--gantt-row-height)] border-b border-border/50 hover:bg-primary/5 cursor-pointer transition-colors group ${index % 2 === 0 ? 'bg-foreground/[0.01]' : 'bg-transparent'}`}
          >
            <div className="flex-1 px-6 truncate flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${task.isCritical ? 'bg-purple-500 shadow-[0_0_8px_rgba(124,58,237,0.5)]' : 'bg-blue-500'}`}></div>
              <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{task.name}</span>
            </div>
            <div className="w-24 px-4 text-center text-[11px] font-semibold text-foreground-muted">
              {format(new Date(task.startDate), 'MMM dd')}
            </div>
            <div className="w-24 px-4 text-center text-[11px] font-semibold text-foreground-muted">
              {format(new Date(task.endDate), 'MMM dd')}
            </div>
            <div className="w-20 px-4 text-center">
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${task.progress === 100 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-primary/10 text-primary'}`}>
                {task.progress}%
              </span>
            </div>
            <div className="w-24 px-4 flex justify-center">
              <StatusBadge status={task.status} task={task} />
            </div>
          </div>
        ))}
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
