import React from "react";
import Card from "./Card.jsx";

export default function PageHeader({
  eyebrow,
  title,
  description,
  actions = null,
  className = "",
  variant = "static"
}) {
  return (
    <Card
      variant={variant}
      className={`relative overflow-hidden bg-gradient-to-r from-primary/5 via-transparent to-transparent border-border/60 ${className}`}
      padding="lg"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
        <div className="space-y-1">
          {eyebrow ? (
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-2xl md:text-3xl font-black text-foreground tracking-tight">
            {title}
          </h1>
          {description ? (
            <p className="text-xs md:text-sm font-medium text-foreground-muted max-w-3xl leading-relaxed mt-1">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            {actions}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
