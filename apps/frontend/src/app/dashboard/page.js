"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Plus,
} from "lucide-react";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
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

  const columns = [
    {
      key: "invoiceNumber",
      header: "Invoice",
      render: (row) => (
        <Link
          href={`/invoices/${row._id}`}
          className="font-semibold text-primary hover:text-primary-hover"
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
      header: "Issued",
      render: (row) => (
        <span className="text-muted">{formatDate(row.createdAt)}</span>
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
        <span className="font-semibold text-ink">
          {formatMoneyFromCents(row.totalAmountCents)}
        </span>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-8">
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

        {/* 4 Summary Cards */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 w-full rounded-theme" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Invoices"
              value={String(summary?.invoiceCount ?? 0)}
              hint={`${summary?.paidCount ?? 0} Paid · ${summary?.unpaidCount ?? 0} Unpaid`}
              icon={FileText}
              tone="neutral"
            />
            <StatCard
              label="Total Billed"
              value={formatMoneyFromCents(summary?.totalBilledCents ?? 0)}
              hint="All issued invoices"
              icon={DollarSign}
              tone="neutral"
            />
            <StatCard
              label="Paid Amount"
              value={formatMoneyFromCents(summary?.paidAmountCents ?? 0)}
              hint={`${summary?.paidCount ?? 0} settled`}
              icon={CheckCircle2}
              tone="paid"
            />
            <StatCard
              label="Unpaid Amount"
              value={formatMoneyFromCents(summary?.unpaidAmountCents ?? 0)}
              hint={`${summary?.unpaidCount ?? 0} pending payment`}
              icon={Clock}
              tone="unpaid"
            />
          </div>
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
              <p className="text-sm text-muted">
                Latest 5 invoices across your customers.
              </p>
            </div>
            <Link
              href="/invoices"
              className="text-sm font-medium text-primary hover:text-primary-hover"
            >
              View all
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
