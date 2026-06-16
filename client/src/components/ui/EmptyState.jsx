import React from "react";
import { Inbox } from "lucide-react";
import Button from "./Button.jsx";

export default function EmptyState({
  icon,
  title = "No data found",
  message = "There's nothing to display yet.",
  actionLabel,
  onAction,
  className = "",
}) {
  const Icon = icon || Inbox;

  return (
    <div
      className={[
        "flex flex-col items-center justify-center text-center p-12",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="w-14 h-14 rounded-2xl bg-foreground/5 border border-border flex items-center justify-center mb-4">
        <Icon size={24} className="text-foreground-muted/50" />
      </div>
      <h3 className="text-sm font-bold text-foreground mb-1">{title}</h3>
      <p className="text-xs text-foreground-muted max-w-sm mb-4">{message}</p>
      {actionLabel && onAction ? (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
