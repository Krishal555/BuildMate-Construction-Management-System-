import React, { useMemo } from 'react';
import { differenceInDays, addDays, startOfDay } from 'date-fns';
import GanttTaskBar from './GanttTaskBar';
import GanttDependencyLines from './GanttDependencyLines';

const GanttTimeline = ({ tasks, dateRange, dayWidth, onTaskChange, onSelectTask }) => {
  const rowHeight = 56;
  const todayPos = useMemo(() => {
    const today = startOfDay(new Date());
    if (today < dateRange.start || today > dateRange.end) return -1;
    return differenceInDays(today, dateRange.start) * dayWidth;
  }, [dateRange, dayWidth]);

  return (
    <div className="absolute inset-0">
      {/* Background Grid */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: Math.ceil((dateRange.end - dateRange.start) / (1000 * 60 * 60 * 24)) }).map((_, i) => {
          const date = addDays(dateRange.start, i);
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          return (
            <div
              key={i}
              className={`absolute top-0 bottom-0 border-r border-border/10 ${isWeekend && dayWidth > 20 ? 'bg-foreground/[0.015]' : ''}`}
              style={{ left: i * dayWidth, width: dayWidth }}
            />
          );
        })}
        {/* Zebra Row Backgrounds */}
        {tasks.map((_, i) => (
          <div
            key={i}
            className={`absolute left-0 right-0 h-[56px] border-b border-border/5 text-[9px] ${i % 2 === 0 ? 'bg-foreground/[0.005]' : ''}`}
            style={{ top: i * rowHeight }}
          />
        ))}
      </div>

      {/* Today line */}
      {todayPos !== -1 && (
        <div
          className="absolute top-0 bottom-0 w-px bg-primary z-10 shadow-[0_0_10px_rgba(249,115,22,0.5)]"
          style={{ left: todayPos }}
        >
          <div className="absolute top-0 -translate-x-1/2 bg-primary text-white text-[8px] font-black px-1.5 py-0.5 rounded-b uppercase tracking-tighter">Today</div>
        </div>
      )}

      {/* Dependency Lines (SVG Layer) */}
      <GanttDependencyLines tasks={tasks} dateRange={dateRange} dayWidth={dayWidth} rowHeight={rowHeight} />

      {/* Task Bars */}
      <div className="relative z-20">
        {tasks.map((task, index) => (
          <GanttTaskBar
            key={task.id || index}
            task={task}
            index={index}
            dateRange={dateRange}
            dayWidth={dayWidth}
            rowHeight={rowHeight}
            onTaskChange={onTaskChange}
            onSelectTask={onSelectTask}
          />
        ))}
      </div>
    </div>
  );
};

export default GanttTimeline;
