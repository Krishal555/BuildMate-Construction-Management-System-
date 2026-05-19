import React from "react";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-black uppercase tracking-widest text-center transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97] select-none shrink-0";

const variants = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-sm shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 focus-visible:ring-primary/40 border border-transparent",
  secondary: "bg-card text-foreground border border-border hover:bg-foreground/5 hover:border-border-strong shadow-xs focus-visible:ring-foreground/20",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/10 hover:shadow-lg hover:shadow-red-600/20 focus-visible:ring-red-500/40 border border-transparent",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/10 hover:shadow-lg hover:shadow-emerald-600/20 focus-visible:ring-emerald-500/40 border border-transparent",
  ghost: "text-foreground-muted hover:text-foreground hover:bg-foreground/5 focus-visible:ring-foreground/10 border border-transparent",
  outline: "bg-transparent border border-border text-foreground hover:bg-foreground/5 focus-visible:ring-foreground/10",
};

const sizes = {
  sm: "px-3.5 py-2 text-[10px] tracking-wider",
  md: "px-4.5 py-2.5 text-xs tracking-widest",
  lg: "px-6 py-3.5 text-xs tracking-widest",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  loading = false,
  iconLeft = null,
  iconRight = null,
  ...props
}) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin -ml-0.5 mr-0.5 h-3.5 w-3.5 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : iconLeft ? (
        <span className="shrink-0 flex items-center">{iconLeft}</span>
      ) : null}
      
      <span className="leading-none">{children}</span>

      {!loading && iconRight ? (
        <span className="shrink-0 flex items-center">{iconRight}</span>
      ) : null}
    </button>
  );
}
