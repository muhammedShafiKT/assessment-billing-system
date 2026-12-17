import { Card } from "./Card";

const TONE_ICON_CLASSES = {
  neutral: "bg-primary-soft text-primary",
  paid: "bg-paid-bg text-paid-text",
  unpaid: "bg-unpaid-bg text-unpaid-text",
  overdue: "bg-overdue-bg text-overdue-text",
};

/**
 * Dashboard KPI card with Stitch SaaS layout and tabular-nums alignment.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  className = "",
}) {
  return (
    <Card className={["p-6", className].join(" ")}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon && (
          <div
            className={[
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              TONE_ICON_CLASSES[tone] || TONE_ICON_CLASSES.neutral,
            ].join(" ")}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
    </Card>
  );
}
