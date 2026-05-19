import React from "react";

export default function Table({ columns = [], children, className = "" }) {
  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-border/80 dark:border-border/30 bg-card shadow-card ${className}`}>
      <div className="w-full overflow-x-auto custom-scrollbar">
        <table className="min-w-full text-sm divide-y divide-border/60">
          <thead className="bg-foreground/[0.02] dark:bg-foreground/[0.01] select-none">
            <tr>
              {columns.map((col) => (
                <th
                  key={col}
                  className="px-5 py-4 text-left text-[10px] font-black uppercase tracking-wider text-foreground-muted whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40 bg-card/40">
            {children}
          </tbody>
        </table>
      </div>
    </div>
  );
}
