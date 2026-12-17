"use client";

import { BellRing, CheckCircle2, AlertCircle, X } from "lucide-react";

const TOAST_STYLES = {
  info: {
    container: "border-primary/25 bg-surface",
    iconWrap: "bg-primary-soft text-primary",
    Icon: BellRing,
  },
  success: {
    container: "border-paid-border bg-surface",
    iconWrap: "bg-paid-bg text-paid-text",
    Icon: CheckCircle2,
  },
  error: {
    container: "border-danger-border bg-surface",
    iconWrap: "bg-danger-bg text-danger-text",
    Icon: AlertCircle,
  },
};

/**
 * Accessible toast notification for real-time events ("notification:new") and user feedback.
 */
export function Toast({
  title,
  message,
  meta,
  variant = "info",
  onDismiss,
  className = "",
}) {
  const style = TOAST_STYLES[variant] || TOAST_STYLES.info;
  const Icon = style.Icon;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={[
        "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border p-4 shadow-popover",
        style.container,
        className,
      ].join(" ")}
    >
      <div
        className={[
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          style.iconWrap,
        ].join(" ")}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        {title && <p className="text-sm font-semibold text-ink">{title}</p>}
        {message && <p className="mt-0.5 text-sm text-muted">{message}</p>}
        {meta && <p className="mt-1 text-xs font-medium text-muted">{meta}</p>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 text-muted transition-colors hover:bg-surface-subtle hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/**
 * Fixed viewport stack for active toast notifications.
 */
export function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          title={toast.title}
          message={toast.message}
          meta={toast.meta}
          variant={toast.variant}
          onDismiss={() => onDismiss?.(toast.id)}
        />
      ))}
    </div>
  );
}
