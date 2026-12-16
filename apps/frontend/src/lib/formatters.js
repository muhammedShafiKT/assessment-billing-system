const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format an integer cent amount (from billing-service) into a currency string.
 */
export function formatMoneyFromCents(cents) {
  const numericCents = Number(cents);
  if (!Number.isFinite(numericCents)) {
    return currencyFormatter.format(0);
  }
  return currencyFormatter.format(numericCents / 100);
}

/**
 * Format an ISO date string into a concise readable date.
 */
export function formatDate(dateInput) {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
