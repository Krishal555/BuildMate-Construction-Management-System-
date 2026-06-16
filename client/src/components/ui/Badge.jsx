import React from "react";

const variants = {
  default: "bg-foreground/5 text-foreground-muted border-border",
  primary: "bg-primary/10 text-primary border-primary/20",
  success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  danger: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  info: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

const sizes = {
  sm: "text-[9px] px-1.5 py-0.5",
  md: "text-[10px] px-2 py-0.5",
  lg: "text-xs px-2.5 py-1",
};

export default function Badge({
  children,
  variant = "default",
  size = "md",
  dot = false,
  className = "",
  ...props
}) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 font-bold rounded-full border",
        variants[variant] || variants.default,
        sizes[size] || sizes.md,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {dot ? (
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            variant === "success"
              ? "bg-emerald-400"
              : variant === "warning"
              ? "bg-amber-400"
              : variant === "danger"
              ? "bg-rose-400"
              : variant === "primary"
              ? "bg-primary"
              : "bg-foreground-muted"
          }`}
        />
      ) : null}
      {children}
    </span>
  );
}
