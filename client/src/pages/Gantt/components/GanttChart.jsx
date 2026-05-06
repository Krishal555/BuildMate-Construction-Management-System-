import React, { useRef, useEffect, useState, useMemo } from 'react';
import { format, addDays, differenceInDays, startOfDay } from 'date-fns';
import GanttTable from './GanttTable';
import GanttTimeline from './GanttTimeline';

const GanttChart = ({ tasks, viewMode, onTaskChange, onSelectTask }) => {
  const tableRef = useRef(null);
  const timelineGridRef = useRef(null);
  const timelineHeaderRef = useRef(null);

  // Find date range for the timeline
  const dateRange = useMemo(() => {
    if (tasks.length === 0) {
      const today = startOfDay(new Date());
      return { start: today, end: addDays(today, 60) };
    }
    const starts = tasks.map(t => new Date(t.startDate).getTime());
    const ends = tasks.map(t => new Date(t.endDate).getTime());
    const minStart = startOfDay(new Date(Math.min(...starts)));
    const maxEnd = startOfDay(new Date(Math.max(...ends)));

    // Add buffer
    return {
      start: addDays(minStart, -14),
      end: addDays(maxEnd, 30)
    };
  }, [tasks]);

  const totalDays = Math.ceil((dateRange.end - dateRange.start) / (1000 * 60 * 60 * 24));
  const dayWidth = viewMode === 'Month' ? 10 : viewMode === 'Week' ? 40 : 100;

  // Sync scroll between table and timeline grid
  const handleTableScroll = (e) => {
    if (timelineGridRef.current) {
      timelineGridRef.current.scrollTop = e.target.scrollTop;
    }
  };

  const handleTimelineScroll = (e) => {
    if (tableRef.current) {
      tableRef.current.scrollTop = e.target.scrollTop;
    }
    if (timelineHeaderRef.current) {
      timelineHeaderRef.current.scrollLeft = e.target.scrollLeft;
    }
  };

  useEffect(() => {
    const scrollToday = () => {
      const today = startOfDay(new Date());
      if (today >= dateRange.start && today <= dateRange.end) {
        const diff = differenceInDays(today, dateRange.start);
        const scrollPos = diff * dayWidth - 200;
        if (timelineGridRef.current) {
          timelineGridRef.current.scrollLeft = scrollPos;
        }
      }
    };
    window.addEventListener('gantt-scroll-today', scrollToday);
    setTimeout(scrollToday, 100);
    return () => window.removeEventListener('gantt-scroll-today', scrollToday);
  }, [dateRange, dayWidth]);

  return (
    <div 
      className="flex bg-card border border-border/60 rounded-2xl overflow-hidden h-full shadow-sm"
      style={{ '--gantt-table-width': '420px', '--gantt-row-height': '56px' }}
    >
      {/* Left side: TABLE */}
      <div
        ref={tableRef}
        onScroll={handleTableScroll}
        className="w-[var(--gantt-table-width)] flex-shrink-0 border-r border-border/60 overflow-y-auto hidden md:block scrollbar-hide z-40 bg-card shadow-sm"
        style={{ scrollbarWidth: 'none' }}
      >
        <GanttTable tasks={tasks} onSelectTask={onSelectTask} />
      </div>

      {/* Right side: TIMELINE */}
      <div className="flex-1 flex flex-col overflow-hidden relative bg-foreground/[0.01]">
        {/* Timeline Header */}
        <div
          ref={timelineHeaderRef}
          className="overflow-hidden border-b border-border bg-card z-30"
        >
          <div style={{ width: totalDays * dayWidth }}>
            <TimelineHeader start={dateRange.start} days={totalDays} dayWidth={dayWidth} />
          </div>
        </div>

        {/* Timeline Grid */}
        <div
          ref={timelineGridRef}
          onScroll={handleTimelineScroll}
          className="flex-1 overflow-auto custom-scrollbar relative"
        >
          {/* Vertical Grid Lines */}
          <div className="absolute inset-0 pointer-events-none flex" style={{ width: totalDays * dayWidth }}>
            {Array.from({ length: totalDays }).map((_, i) => (
              <div 
                key={i} 
                className="h-full border-r border-border/20" 
                style={{ width: dayWidth }}
              />
            ))}
          </div>

          <div style={{ width: totalDays * dayWidth, height: Math.max(tasks.length * 56, 700), position: 'relative' }}>
            <GanttTimeline
              tasks={tasks}
              dateRange={dateRange}
              dayWidth={dayWidth}
              onTaskChange={onTaskChange}
              onSelectTask={onSelectTask}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const TimelineHeader = ({ start, days, dayWidth }) => {
  const dates = Array.from({ length: days }, (_, i) => addDays(start, i));

  const months = useMemo(() => {
    const res = [];
    dates.forEach((date, i) => {
      const monthStr = format(date, 'MMMM yyyy');
      if (res.length === 0 || res[res.length - 1].label !== monthStr) {
        res.push({ label: monthStr, startIndex: i, count: 1 });
      } else {
        res[res.length - 1].count++;
      }
    });
    return res;
  }, [dates]);

  return (
    <div className="flex flex-col select-none">
      <div className="flex border-b border-border bg-foreground/[0.04]">
        {months.map((m, i) => (
          <div
            key={i}
            className="flex-shrink-0 border-r border-border/50 h-8 flex items-center px-4 text-xs font-semibold tracking-wider text-foreground-muted"
            style={{ width: m.count * dayWidth }}
          >
            {m.label}
          </div>
        ))}
      </div>
      <div className="flex bg-card">
        {dates.map((date, i) => (
          <div 
            key={i}
            className={`flex-shrink-0 border-r border-border/40 flex flex-col items-center justify-center h-10 text-[11px] font-medium ${[0, 6].includes(date.getDay()) ? 'bg-foreground/[0.015]' : ''}`}
            style={{ width: dayWidth }}
          >
            {dayWidth > 30 ? (
              <>
                <span className="text-foreground/80">{format(date, 'd')}</span>
                <span className="text-foreground-muted/60 text-[9px] font-medium mt-0.5">{format(date, 'EEE')}</span>
              </>
            ) : (
              (date.getDay() === 1 || date.getDate() === 1) && (
                <div className="w-[1px] h-2 bg-border/60" />
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default GanttChart;
