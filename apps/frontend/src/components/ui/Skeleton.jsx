/**
 * Accessible loading placeholder blocks.
 */
export function Skeleton({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={["animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800", className].join(" ")}
    />
  );
}

export function TableSkeleton({ rows = 4, columns = 4 }) {
  return (
    <div className="space-y-3 p-6" role="status" aria-label="Loading data">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <Skeleton key={colIdx} className="h-5 w-full" />
          ))}
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
