import React from "react";

export default function Select({
  label,
  hint,
  error,
  options = [],
  placeholder = "Select...",
  className = "",
  containerClassName = "",
  id,
  value,
  onChange,
  ...props
}) {
  const selectId = id || props.name;

  return (
    <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
      {label ? (
        <label
          className="text-xs font-bold uppercase tracking-wider text-foreground-muted select-none"
          htmlFor={selectId}
        >
          {label}
        </label>
      ) : null}

      <div className="relative w-full">
        <select
          id={selectId}
          value={value}
          onChange={onChange}
          className={[
            "w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm text-foreground transition-all duration-300 ease-out bg-input-bg border-border/80 dark:border-border/30 focus:bg-card focus:border-primary focus:ring-4 focus:ring-primary/10 appearance-none cursor-pointer",
            error ? "border-danger focus:border-danger focus:ring-danger/10" : "",
            !value ? "text-foreground-muted/60" : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((opt) => {
            const optValue = typeof opt === "object" ? opt.value : opt;
            const optLabel = typeof opt === "object" ? opt.label : opt;
            return (
              <option key={optValue} value={optValue}>
                {optLabel}
              </option>
            );
          })}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-foreground-muted">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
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
