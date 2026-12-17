/**
 * Surface card container with 8px radius, subtle border, and optional header/footer slots.
 */
export function Card({ children, className = "", ...props }) {
  return (
    <div
      className={[
        "rounded-lg border border-border bg-surface shadow-card",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className = "" }) {
  return (
    <div
      className={[
        "flex flex-col gap-2 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      ].join(" ")}
    >
      <div>
        {title && <h2 className="text-base font-semibold text-ink">{title}</h2>}
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = "" }) {
  return <div className={["p-6", className].join(" ")}>{children}</div>;
}

export function CardFooter({ children, className = "" }) {
  return (
    <div
      className={[
        "border-t border-border bg-surface-subtle/60 px-6 py-4 rounded-b-lg",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}
