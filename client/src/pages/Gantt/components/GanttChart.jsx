import React, { useRef, useEffect, useState, useMemo } from 'react';
import { format, addDays, differenceInDays, startOfDay } from 'date-fns';
import GanttTable from './GanttTable';
import GanttTimeline from './GanttTimeline';

const GanttChart = ({ tasks, viewMode, onTaskChange, onSelectTask }) => {
  const tableRef = useRef(null);
  const timelineGridRef = useRef(null);
  const timelineHeaderRef = useRef(null);
  const [scrollSync, setScrollSync] = useState({ top: 0, left: 0 });

  // Find date range for the timeline
  const dateRange = useMemo(() => {
    if (tasks.length === 0) {
      const today = startOfDay(new Date());
      return { start: today, end: addDays(today, 30) };
    }
    const starts = tasks.map(t => new Date(t.startDate).getTime());
    const ends = tasks.map(t => new Date(t.endDate).getTime());
    const minStart = startOfDay(new Date(Math.min(...starts)));
    const maxEnd = startOfDay(new Date(Math.max(...ends)));

    // Add buffer
    return {
      start: addDays(minStart, -7),
      end: addDays(maxEnd, 14)
    };
  }, [tasks]);

  const totalDays = Math.ceil((dateRange.end - dateRange.start) / (1000 * 60 * 60 * 24));
  const dayWidth = viewMode === 'Month' ? 8 : viewMode === 'Week' ? 25 : 80;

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
        const scrollPos = diff * dayWidth - 200; // Offset for better visibility
        if (timelineGridRef.current) {
          timelineGridRef.current.scrollLeft = scrollPos;
        }
      }
    };
    window.addEventListener('gantt-scroll-today', scrollToday);
    // Initial scroll to today
    setTimeout(scrollToday, 500);
    return () => window.removeEventListener('gantt-scroll-today', scrollToday);
  }, [dateRange, dayWidth]);

  // Scroll to selected task
  useEffect(() => {
    if (tasks.length > 0) {
      const selected = tasks.find(t => t.id === onSelectTask?.id || t.id === scrollSync?.selectedId);
      // Wait, I should pass the selectedTask ID explicitly or use a ref.
      // Better: add an event listener like 'gantt-scroll-task'
    }
  }, [tasks]);

  // Let's use a simpler approach: add a listener to the window that can be triggered from the dashboard.
  useEffect(() => {
    const scrollTask = (e) => {
      const { task } = e.detail;
      if (task && timelineGridRef.current) {
        const diff = differenceInDays(new Date(task.startDate), dateRange.start);
        const scrollPos = diff * dayWidth - 100; // Offset for better visibility
        timelineGridRef.current.scrollTo({
          left: scrollPos,
          behavior: 'smooth'
        });
      }
    };
    window.addEventListener('gantt-scroll-task', scrollTask);
    return () => window.removeEventListener('gantt-scroll-task', scrollTask);
  }, [dateRange, dayWidth]);

  return (
    <div className="flex bg-card border border-border rounded-xl shadow-2xl overflow-hidden h-full min-h-[700px]">
      {/* Left side: TABLE */}
      <div
        ref={tableRef}
        onScroll={handleTableScroll}
        className="w-[var(--gantt-table-width)] flex-shrink-0 border-r border-border overflow-y-auto hidden md:block custom-scrollbar"
        style={{ scrollbarWidth: 'none' }}
      >
        <GanttTable tasks={tasks} onSelectTask={onSelectTask} />
      </div>

      {/* Right side: TIMELINE */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Timeline Header (Sticky) */}
        <div
          ref={timelineHeaderRef}
          className="overflow-hidden border-b border-border bg-foreground/[0.02]"
        >
          <div style={{ width: totalDays * dayWidth }}>
            <TimelineHeader start={dateRange.start} days={totalDays} dayWidth={dayWidth} />
          </div>
        </div>

        {/* Timeline Grid (Scrollable) */}
        <div
          ref={timelineGridRef}
          onScroll={handleTimelineScroll}
          className="flex-1 overflow-auto custom-scrollbar relative"
        >
          <div style={{ width: totalDays * dayWidth, height: tasks.length * 56, position: 'relative' }}>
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

  // Group days by month for the top row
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
      {/* Months Row */}
      <div className="flex border-b border-border bg-foreground/[0.04]">
        {months.map((m, i) => (
          <div
            key={i}
            className="flex-shrink-0 border-r border-border h-8 flex items-center px-4 text-[10px] font-black uppercase tracking-widest text-foreground-muted"
            style={{ width: m.count * dayWidth }}
          >
            {m.label}
          </div>
        ))}
      </div>
      {/* Days Row */}
      <div className="flex bg-background">
        {dates.map((date, i) => (
          <div 
            key={i}
            className={`flex-shrink-0 border-r border-border/40 flex flex-col items-center justify-center h-10 text-[9px] font-semibold ${[0, 6].includes(date.getDay()) ? 'bg-foreground/[0.02]' : ''}`}
            style={{ width: dayWidth }}
          >
            {dayWidth > 30 ? (
              <>
                <span className="text-foreground/80">{format(date, 'd')}</span>
                <span className="text-foreground-muted/40 uppercase text-[7px] font-black">{format(date, 'EEE')}</span>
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
