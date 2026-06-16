import React from "react";
import { AlertTriangle } from "lucide-react";
import Button from "./Button.jsx";

export default function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  fullPage = false,
  className = "",
}) {
  const content = (
    <div
      className={[
        "flex flex-col items-center justify-center text-center p-8",
        fullPage ? "min-h-[60vh]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4">
        <AlertTriangle size={24} className="text-rose-400" />
      </div>
      <h3 className="text-sm font-bold text-foreground mb-1">{title}</h3>
      <p className="text-xs text-foreground-muted max-w-sm mb-4">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      ) : null}
    </div>
  );

  if (fullPage) {
    return <div className="flex items-center justify-center min-h-[50vh]">{content}</div>;
  }

  return content;
}
