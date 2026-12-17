"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Plus,
} from "lucide-react";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
  Card,
  CardBody,
  DataTable,
  PageHeader,
  Skeleton,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { dashboardApi } from "@/lib/api";
import { formatDate, formatMoneyFromCents } from "@/lib/formatters";

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardApi.getSummary();
      setSummary(data.summary);
      setRecentInvoices(data.recentInvoices || []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard metrics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalBilledCents = summary?.totalBilledCents ?? 0;
  const paidAmountCents = summary?.paidAmountCents ?? 0;
  const unpaidAmountCents = summary?.unpaidAmountCents ?? 0;
  const paidRatio =
    totalBilledCents > 0 ? Math.round((paidAmountCents / totalBilledCents) * 100) : 0;
  const unpaidRatio =
    totalBilledCents > 0 ? Math.max(0, 100 - paidRatio) : 0;

  const columns = [
    {
      key: "invoiceNumber",
      header: "Invoice",
      render: (row) => (
        <Link
          href={`/invoices/${row._id}`}
          className="font-semibold text-primary hover:text-primary-hover hover:underline tabular-nums"
        >
          {row.invoiceNumber}
        </Link>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.customer?.name || "—"}</p>
          {row.customer?.email && (
            <p className="text-xs text-muted">{row.customer.email}</p>
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Issued Date",
      render: (row) => (
        <span className="text-muted tabular-nums">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "totalAmountCents",
      header: "Amount",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">
          {formatMoneyFromCents(row.totalAmountCents)}
        </span>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Overview of your invoices, billed volume, and payment status."
          actions={
            <Link href="/invoices?new=1">
              <Button variant="primary">
                <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                New Invoice
              </Button>
            </Link>
          }
        />

        {/* 4 KPI Summary Cards */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Invoices"
              value={String(summary?.invoiceCount ?? 0)}
              hint={`${summary?.paidCount ?? 0} Paid · ${summary?.unpaidCount ?? 0} Unpaid`}
              icon={FileText}
              tone="neutral"
            />
            <StatCard
              label="Total Billed"
              value={formatMoneyFromCents(totalBilledCents)}
              hint="All issued invoices"
              icon={DollarSign}
              tone="neutral"
            />
            <StatCard
              label="Paid Amount"
              value={formatMoneyFromCents(paidAmountCents)}
              hint={`${paidRatio}% collection rate`}
              icon={CheckCircle2}
              tone="paid"
            />
            <StatCard
              label="Unpaid / Pending"
              value={formatMoneyFromCents(unpaidAmountCents)}
              hint={`${summary?.unpaidCount ?? 0} awaiting payment`}
              icon={Clock}
              tone="unpaid"
            />
          </div>
        )}

        {/* Revenue & Payment Status Breakdown */}
        {loading ? (
          <Skeleton className="h-44 w-full rounded-lg" />
        ) : (
          <Card>
            <CardBody className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Revenue &amp; Payment Status
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Live Paid vs. Unpaid volume breakdown across your issued invoices
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
                    <span className="text-muted">Paid ({paidRatio}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
                    <span className="text-muted">Unpaid ({unpaidRatio}%)</span>
                  </div>
                </div>
              </div>

              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle"
                role="img"
                aria-label={`Payment breakdown: ${paidRatio}% paid, ${unpaidRatio}% unpaid`}
              >
                {totalBilledCents > 0 ? (
                  <>
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${paidRatio}%` }}
                    />
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{ width: `${unpaidRatio}%` }}
                    />
                  </>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-muted">Collected</p>
                  <p className="mt-1 text-lg font-bold text-ink tabular-nums">
                    {formatMoneyFromCents(paidAmountCents)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted">Outstanding</p>
                  <p className="mt-1 text-lg font-bold text-ink tabular-nums">
                    {formatMoneyFromCents(unpaidAmountCents)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted">Total Volume</p>
                  <p className="mt-1 text-lg font-bold text-ink tabular-nums">
                    {formatMoneyFromCents(totalBilledCents)}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        {/* Recent Invoices */}
        <section aria-labelledby="recent-invoices-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="recent-invoices-heading"
                className="text-base font-semibold text-ink"
              >
                Recent Invoices
              </h2>
              <p className="text-xs text-muted">
                Latest 5 invoices across your customers.
              </p>
            </div>
            <Link
              href="/invoices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <DataTable
            columns={columns}
            data={recentInvoices}
            loading={loading}
            error={error}
            onRetry={loadDashboard}
            emptyTitle="No invoices yet"
            emptyDescription="Create your first invoice to see revenue metrics and real-time notifications."
            emptyAction={
              <Link href="/invoices?new=1">
                <Button size="sm">Create Invoice</Button>
              </Link>
            }
            caption="Recent invoices"
          />
        </section>
      </div>
    </ProtectedShell>
  );
}
