import { Card } from "./Card";

const TONE_ICON_CLASSES = {
  neutral: "bg-primary-soft text-primary",
  paid: "bg-paid-bg text-paid-text",
  unpaid: "bg-unpaid-bg text-unpaid-text",
};

/**
 * Dashboard KPI card with tabular-nums alignment for counts and monetary totals.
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
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {value}
          </p>
          {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
        </div>
        {Icon && (
          <div
            className={[
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              TONE_ICON_CLASSES[tone] || TONE_ICON_CLASSES.neutral,
            ].join(" ")}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </Card>
  );
}
