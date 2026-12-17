"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Accessible select control with label, placeholder option, and error feedback.
 */
export function Select({
  label,
  id,
  options = [],
  placeholder = "Select an option",
  error,
  helperText,
  required = false,
  className = "",
  containerClassName = "",
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;
  const helperId = `${selectId}-helper`;

  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className={["flex flex-col gap-1.5", containerClassName].join(" ")}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-ink flex items-center gap-1"
        >
          <span>{label}</span>
          {required && (
            <span className="text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={[
            "h-10 w-full appearance-none rounded-lg border bg-surface pl-3.5 pr-9 text-sm text-ink",
            "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
            "disabled:bg-surface-subtle disabled:text-muted disabled:cursor-not-allowed",
            error
              ? "border-danger focus-visible:ring-danger/30 focus-visible:border-danger"
              : "border-border hover:border-slate-300 dark:hover:border-slate-600",
            className,
          ].join(" ")}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger-text">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
