import { Inbox } from "lucide-react";

/**
 * Empty state placeholder with icon, title, description, and optional call-to-action.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = "No records found",
  description,
  action,
  className = "",
}) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center px-6 py-12 text-center",
        className,
      ].join(" ")}
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-subtle border border-border text-muted"
        aria-hidden="true"
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
