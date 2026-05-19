import React from "react";

export default function Input({
  label,
  hint,
  error,
  className = "",
  id,
  as = "input",
  iconLeft = null,
  iconRight = null,
  containerClassName = "",
  ...props
}) {
  const inputId = id || props.name;
  const Field = as === "textarea" ? "textarea" : "input";

  return (
    <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
      {label ? (
        <label
          className="text-xs font-bold uppercase tracking-wider text-foreground-muted select-none"
          htmlFor={inputId}
        >
          {label}
        </label>
      ) : null}

      <div className="relative w-full flex items-center">
        {iconLeft ? (
          <div className="absolute left-3.5 text-foreground-muted pointer-events-none flex items-center justify-center shrink-0">
            {iconLeft}
          </div>
        ) : null}

        <Field
          id={inputId}
          className={[
            "w-full rounded-xl border px-3.5 py-2.5 text-sm text-foreground transition-all duration-300 ease-out bg-input-bg border-border/80 dark:border-border/30 placeholder:text-foreground-muted/60 focus:bg-card focus:border-primary focus:ring-4 focus:ring-primary/10",
            iconLeft ? "pl-10" : "",
            iconRight ? "pr-10" : "",
            error ? "border-danger focus:border-danger focus:ring-danger/10" : "",
            as === "textarea" ? "min-h-[100px] resize-y" : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />

        {iconRight ? (
          <div className="absolute right-3.5 text-foreground-muted pointer-events-none flex items-center justify-center shrink-0">
            {iconRight}
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="text-xs font-semibold text-danger animate-in fade-in duration-300">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-foreground-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
