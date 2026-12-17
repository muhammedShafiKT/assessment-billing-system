"use client";

import { useId } from "react";

/**
 * Accessible text/number/email input with label, helper text, optional trailing slot, and error message.
 */
export function Input({
  label,
  id,
  error,
  helperText,
  rightElement,
  required = false,
  className = "",
  containerClassName = "",
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className={["flex flex-col gap-1.5", containerClassName].join(" ")}>
      {label && (
        <label
          htmlFor={inputId}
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
        <input
          id={inputId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={[
            "h-10 w-full rounded-lg border bg-surface px-3.5 text-sm text-ink",
            "placeholder:text-muted transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary",
            "disabled:bg-surface-subtle disabled:text-muted disabled:cursor-not-allowed",
            rightElement ? "pr-10" : "",
            error
              ? "border-danger focus-visible:ring-danger/30 focus-visible:border-danger"
              : "border-border hover:border-slate-300 dark:hover:border-slate-600",
            className,
          ].join(" ")}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {rightElement}
          </div>
        )}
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
