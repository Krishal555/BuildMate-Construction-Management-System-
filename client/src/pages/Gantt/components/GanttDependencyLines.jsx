import React from 'react';
import { differenceInDays } from 'date-fns';

const GanttDependencyLines = ({ tasks, dateRange, dayWidth, rowHeight }) => {
  const lines = [];

  tasks.forEach((task, targetIndex) => {
    if (task.dependencies && task.dependencies.length > 0) {
      task.dependencies.forEach(depId => {
        const sourceIndex = tasks.findIndex(t => t.id === depId || t._id === depId);
        if (sourceIndex !== -1) {
          const sourceTask = tasks[sourceIndex];
          
          const startX = (differenceInDays(new Date(sourceTask.endDate), dateRange.start)) * dayWidth;
          const startY = (sourceIndex * rowHeight) + (rowHeight / 2);
          
          const endX = (differenceInDays(new Date(task.startDate), dateRange.start)) * dayWidth;
          const endY = (targetIndex * rowHeight) + (rowHeight / 2);

          lines.push({ startX, startY, endX, endY, id: `${depId}-${task.id}` });
        }
      });
    }
  });

  return (
    <svg className="absolute inset-0 pointer-events-none w-full h-full z-0 overflow-visible">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--color-border)" />
        </marker>
      </defs>
      {lines.map((line) => {
        const midX = line.startX + (line.endX - line.startX) / 2;
        // Simple "S" curve or elbow
        const path = `M ${line.startX} ${line.startY} 
                      L ${line.startX + 10} ${line.startY} 
                      C ${midX} ${line.startY}, ${midX} ${line.endY}, ${line.endX - 10} ${line.endY} 
                      L ${line.endX} ${line.endY}`;
        
        return (
          <path
            key={line.id}
            d={path}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth="1.5"
            markerEnd="url(#arrow)"
            className="opacity-40 transition-all duration-300"
          />
        );
      })}
    </svg>
  );
};

export default GanttDependencyLines;
