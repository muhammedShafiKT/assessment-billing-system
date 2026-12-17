const STATUS_CONFIG = {
  Paid: {
    label: "Paid",
    badgeClass: "bg-paid-bg text-paid-text border-paid-border",
    dotClass: "bg-emerald-500",
  },
  Unpaid: {
    label: "Unpaid",
    badgeClass: "bg-unpaid-bg text-unpaid-text border-unpaid-border",
    dotClass: "bg-amber-500",
  },
  Pending: {
    label: "Pending",
    badgeClass: "bg-unpaid-bg text-unpaid-text border-unpaid-border",
    dotClass: "bg-amber-500",
  },
  Overdue: {
    label: "Overdue",
    badgeClass: "bg-overdue-bg text-overdue-text border-overdue-border",
    dotClass: "bg-red-500",
  },
  Draft: {
    label: "Draft",
    badgeClass: "bg-draft-bg text-draft-text border-draft-border",
    dotClass: "bg-slate-400",
  },
};

/**
 * Invoice status pill supporting Paid (green), Unpaid/Pending (amber), Overdue (red), and Draft (gray).
 */
export function StatusBadge({ status, className = "" }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.Unpaid;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        config.badgeClass,
        className,
      ].join(" ")}
    >
      <span
        className={["h-1.5 w-1.5 rounded-full", config.dotClass].join(" ")}
        aria-hidden="true"
      />
      <span>{config.label}</span>
    </span>
  );
}
