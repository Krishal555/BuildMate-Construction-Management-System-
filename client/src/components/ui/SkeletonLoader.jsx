import React from "react";

export default function SkeletonLoader({
  rows = 4,
  type = "table",
  className = "",
}) {
  if (type === "card") {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
        {[...Array(rows)].map((_, i) => (
          <div key={i} className="card p-5 animate-pulse space-y-3">
            <div className="h-4 bg-foreground/10 rounded w-3/4" />
            <div className="h-3 bg-foreground/10 rounded w-1/2" />
            <div className="h-8 bg-foreground/10 rounded w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (type === "list") {
    return (
      <div className={`space-y-2 ${className}`}>
        {[...Array(rows)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-foreground/10 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-foreground/10 rounded w-3/5" />
              <div className="h-2 bg-foreground/10 rounded w-2/5" />
            </div>
            <div className="h-6 w-16 bg-foreground/10 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`card overflow-hidden animate-pulse ${className}`}>
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="px-5 py-4 border-b border-border">
          <div className="h-4 bg-foreground/10 rounded w-1/2" />
        </div>
      ))}
    </div>
  );
}
