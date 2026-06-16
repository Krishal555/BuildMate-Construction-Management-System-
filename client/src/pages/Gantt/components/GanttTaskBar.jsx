import React, { useState, useRef, useEffect } from 'react';
import { differenceInDays, addDays } from 'date-fns';
import { FaHardHat, FaDollarSign } from 'react-icons/fa';

const GanttTaskBar = ({ task, index, dateRange, dayWidth, rowHeight, onTaskChange, onSelectTask }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(null); // 'left' or 'right'
  const [tempPos, setTempPos] = useState(null);
  const startPosRef = useRef(0);

  const left = differenceInDays(new Date(task.startDate), dateRange.start) * dayWidth;
  const width = Math.max(differenceInDays(new Date(task.endDate), new Date(task.startDate)) * dayWidth, dayWidth); // min 1 day width

  const handleDragStart = (e) => {
    e.stopPropagation();
    setIsDragging(true);
    startPosRef.current = e.clientX;
    setTempPos({ left, width });
  };

  const handleResizeStart = (e, dir) => {
    e.stopPropagation();
    setIsResizing(dir);
    startPosRef.current = e.clientX;
    setTempPos({ left, width });
  };

  useEffect(() => {
    const handleMove = (e) => {
      if (!isDragging && !isResizing) return;

      const delta = e.clientX - startPosRef.current;
      const dayDelta = Math.round(delta / dayWidth);

      if (isDragging) {
        setTempPos({
          left: (differenceInDays(new Date(task.startDate), dateRange.start) + dayDelta) * dayWidth,
          width
        });
      } else if (isResizing === 'left') {
        setTempPos({
          left: (differenceInDays(new Date(task.startDate), dateRange.start) + dayDelta) * dayWidth,
          width: width - (dayDelta * dayWidth)
        });
      } else if (isResizing === 'right') {
        setTempPos({
          left,
          width: width + (dayDelta * dayWidth)
        });
      }
    };

    const handleEnd = () => {
      if (isDragging || isResizing) {
        const dayDelta = Math.round((tempPos.left - left) / dayWidth);
        const widthDelta = Math.round((tempPos.width - width) / dayWidth);

        let newStart = new Date(task.startDate);
        let newEnd = new Date(task.endDate);

        if (isDragging) {
          newStart = addDays(newStart, dayDelta);
          newEnd = addDays(newEnd, dayDelta);
        } else if (isResizing === 'left') {
          newStart = addDays(newStart, dayDelta);
        } else if (isResizing === 'right') {
          newEnd = addDays(newEnd, widthDelta);
        }

        if (newStart <= newEnd) {
          onTaskChange({ ...task, start: newStart, end: newEnd });
        }
      }
      setIsDragging(false);
      setIsResizing(null);
      setTempPos(null);
    };

    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
    };
  }, [isDragging, isResizing, tempPos]);

  const displayLeft = tempPos ? tempPos.left : left;
  const displayWidth = tempPos ? tempPos.width : width;

  // Colors based on type and status
  let barColor = 'var(--gantt-operation)';
  if (task.type === 'milestone') barColor = 'var(--gantt-milestone)';
  else if (task.type === 'project') barColor = 'var(--color-foreground)'; // Parent phase
  else if (task.isCritical) barColor = 'var(--gantt-critical)';
  else if (task.progress >= 100) barColor = 'var(--gantt-completed)';
  else if (new Date(task.endDate) < new Date() && task.progress < 100) barColor = 'var(--gantt-risk)';

  return (
    <div
      className="absolute flex items-center group touch-none"
      style={{
        top: index * rowHeight,
        height: rowHeight,
        left: displayLeft,
        width: displayWidth,
        transition: (isDragging || isResizing) ? 'none' : 'all 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
      }}
      onClick={(e) => { e.stopPropagation(); onSelectTask(task); }}
    >
      {task.type === 'milestone' ? (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            className="w-3.5 h-3.5 rotate-45 border-2 border-border shadow-sm z-10"
            style={{ backgroundColor: barColor }}
          />
          <span className="absolute left-6 text-[11px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-card px-2.5 py-1 rounded-md border border-border/60 shadow-md z-50">
            {task.name}
          </span>
        </div>
      ) : task.type === 'project' ? (
        <div className="relative w-full h-4 flex items-center mt-2">
          {/* Parent Bracket Style */}
          <div className="absolute top-0 bottom-0 left-0 w-[3px] bg-foreground/80 rounded-l-sm" />
          <div className="absolute top-0 bottom-0 right-0 w-[3px] bg-foreground/80 rounded-r-sm" />
          <div className="w-full h-[2px] bg-foreground/20 mt-auto mb-0" />
          <span className="absolute -top-5 left-1 text-[11px] font-semibold text-foreground truncate w-full">
            {task.name}
          </span>
        </div>
      ) : (
        <div
          className="relative w-full h-[30px] rounded-md shadow-sm overflow-hidden flex items-center cursor-move hover:shadow-md transition-shadow"
          style={{ backgroundColor: `color-mix(in srgb, ${barColor}, transparent 85%)`, border: `1px solid color-mix(in srgb, ${barColor}, transparent 50%)` }}
          onMouseDown={handleDragStart}
        >
          {/* Progress fill */}
          <div
            className="absolute top-0 bottom-0 left-0 transition-all duration-500 opacity-20"
            style={{ width: `${task.progress}%`, backgroundColor: barColor }}
          />
          <div
            className="absolute bottom-0 left-0 h-[3px] transition-all duration-500"
            style={{ width: `${task.progress}%`, backgroundColor: barColor }}
          />

          <div className="relative z-10 px-3 flex items-center gap-2 flex-1 min-w-0">
            <span className="text-xs font-medium text-foreground truncate">
              {task.name}
            </span>
            {task.customLabel && (
              <span className="text-[10px] font-medium bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md text-foreground-muted truncate max-w-[80px]">
                {task.customLabel}
              </span>
            )}
          </div>

          {/* Resource & Status Indicators */}
          <div className="relative z-10 flex items-center gap-3 pr-3">
            {displayWidth > 150 && (
              <div className="flex gap-2 mr-1 opacity-70 group-hover:opacity-100 transition-opacity">
                {task.laborUnits > 5 && <div className="flex items-center gap-1.5 text-[10px] font-medium bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md text-foreground-muted"><FaHardHat size={10} /> {task.laborUnits}</div>}
                {task.budgetCost > 5000 && <div className="flex items-center gap-1.5 text-[10px] font-medium bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md text-foreground-muted"><FaDollarSign size={10} /> {Math.round(task.budgetCost / 1000)}k</div>}
              </div>
            )}
            {/* Status pulse/dot */}
            <div className={`w-1.5 h-1.5 rounded-full ${task.status === 'Completed' ? 'bg-emerald-500' : 'bg-primary/50'}`}></div>
          </div>

          {/* Resize handles */}
          <div
            className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-primary/20 transition-colors z-20"
            onMouseDown={(e) => handleResizeStart(e, 'left')}
          />
          <div
            className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-primary/20 transition-colors z-20"
            onMouseDown={(e) => handleResizeStart(e, 'right')}
          />
        </div>
      )}
    </div>
  );
};

export default GanttTaskBar;
