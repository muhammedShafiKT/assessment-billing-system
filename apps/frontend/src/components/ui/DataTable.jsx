"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { Card } from "./Card";
import { EmptyState } from "./EmptyState";
import { TableSkeleton } from "./Skeleton";

/**
 * Responsive data table:
 * - Semantic <table> on md+ screens with aligned numeric columns.
 * - Stacked cards on mobile (< md) screens.
 * - Built-in loading, error (with optional retry), and empty states.
 */
export function DataTable({
  columns = [],
  data = [],
  keyField = "_id",
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "No records yet",
  emptyDescription = "Records will appear here once created.",
  emptyAction,
  renderMobileCard,
  caption,
  footer,
  className = "",
}) {
  if (loading) {
    return (
      <Card className={className}>
        <TableSkeleton rows={4} columns={Math.min(columns.length || 4, 4)} />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={["p-8", className].join(" ")}>
        <div
          role="alert"
          className="flex flex-col items-center justify-center text-center"
        >
          <div
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-danger-bg border border-danger-border text-danger-text"
            aria-hidden="true"
          >
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-ink">
            Unable to load data
          </h3>
          <p className="mt-1 max-w-md text-sm text-muted">
            {typeof error === "string" ? error : "Something went wrong. Please try again."}
          </p>
          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={onRetry}
            >
              <RefreshCw className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
              Try again
            </Button>
          )}
        </div>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className={className}>
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </Card>
    );
  }

  return (
    <div className={className}>
      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead className="border-b border-border bg-surface-subtle/80 text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={[
                      "px-6 py-3.5 whitespace-nowrap",
                      col.align === "right" ? "text-right" : "text-left",
                      col.headerClassName || "",
                    ].join(" ")}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {data.map((row, rowIndex) => {
                const rowKey = row[keyField] ?? rowIndex;
                return (
                  <tr
                    key={rowKey}
                    className="transition-colors hover:bg-surface-subtle/60"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={[
                          "px-6 py-4 text-ink align-middle",
                          col.align === "right" ? "text-right tabular-nums" : "text-left",
                          col.cellClassName || "",
                        ].join(" ")}
                      >
                        {col.render ? col.render(row) : row[col.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {footer && (
          <div className="border-t border-border bg-surface px-6 py-3">
            {footer}
          </div>
        )}
      </Card>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {data.map((row, rowIndex) => {
          const rowKey = row[keyField] ?? rowIndex;
          if (renderMobileCard) {
            return <div key={rowKey}>{renderMobileCard(row)}</div>;
          }
          return (
            <Card key={rowKey} className="p-4 space-y-2.5">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <span className="text-xs font-medium text-muted">
                    {col.header}
                  </span>
                  <span
                    className={[
                      "text-ink font-medium text-right",
                      col.align === "right" ? "tabular-nums" : "",
                    ].join(" ")}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? "—"}
                  </span>
                </div>
              ))}
            </Card>
          );
        })}
        {footer && (
          <Card className="px-4 py-3">{footer}</Card>
        )}
      </div>
    </div>
  );
}
