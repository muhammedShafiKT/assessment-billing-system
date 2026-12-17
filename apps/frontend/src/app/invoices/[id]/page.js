"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react";
import { InvoiceFormModal } from "@/components/invoices/InvoiceFormModal";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  PageHeader,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { invoicesApi } from "@/lib/api";
import { formatDate, formatMoneyFromCents } from "@/lib/formatters";

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params?.id;
  const { showToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmPayOpen, setConfirmPayOpen] = useState(false);
  const [paying, setPaying] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await invoicesApi.getById(invoiceId);
      setInvoice(data.invoice);
    } catch (err) {
      setError(err.message || "Failed to load invoice");
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleUpdateInvoice = async (payload) => {
    setSaving(true);
    try {
      const res = await invoicesApi.update(invoice._id, payload);
      setInvoice(res.invoice);
      setEditOpen(false);
      showToast({
        variant: "success",
        title: "Invoice updated",
        message: `${res.invoice.invoiceNumber} updated successfully.`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPay = async () => {
    if (!invoice) return;
    setPaying(true);
    try {
      const res = await invoicesApi.markPaid(invoice._id);
      setInvoice(res.invoice);
      setConfirmPayOpen(false);
      showToast({
        variant: "success",
        title: "Invoice marked as Paid",
        message: `${res.invoice.invoiceNumber} is now Paid.`,
      });
    } catch (err) {
      showToast({
        variant: "error",
        title: "Payment failed",
        message: err.message || "Unable to update invoice status",
      });
    } finally {
      setPaying(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!invoice) return;
    setDeleting(true);
    try {
      await invoicesApi.remove(invoice._id);
      setConfirmDeleteOpen(false);
      showToast({
        variant: "success",
        title: "Invoice deleted",
        message: `${invoice.invoiceNumber} has been deleted.`,
      });
      router.replace("/invoices");
    } catch (err) {
      showToast({
        variant: "error",
        title: "Delete failed",
        message: err.message || "Unable to delete invoice",
      });
    } finally {
      setDeleting(false);
    }
  };

  const itemColumns = [
    {
      key: "description",
      header: "Description",
      render: (row) => <span className="font-medium text-ink">{row.description}</span>,
    },
    {
      key: "quantity",
      header: "Quantity",
      align: "right",
      render: (row) => <span className="text-muted tabular-nums">{row.quantity}</span>,
    },
    {
      key: "unitPriceCents",
      header: "Unit Price",
      align: "right",
      render: (row) => (
        <span className="text-muted tabular-nums">
          {formatMoneyFromCents(row.unitPriceCents)}
        </span>
      ),
    },
    {
      key: "lineTotalCents",
      header: "Line Total",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ink tabular-nums">
          {formatMoneyFromCents(row.lineTotalCents)}
        </span>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-6">
        <div className="no-print">
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Invoices
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        ) : error || !invoice ? (
          <Card className="p-8">
            <div role="alert" className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-danger-bg border border-danger-border text-danger-text">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-ink">
                Unable to load invoice
              </h2>
              <p className="mt-1 text-sm text-muted">
                {error || "Invoice could not be found."}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={loadInvoice}
              >
                Try again
              </Button>
            </div>
          </Card>
        ) : (
          <>
            <PageHeader
              className="no-print"
              title={
                <span className="inline-flex flex-wrap items-center gap-3 tabular-nums">
                  <span>{invoice.invoiceNumber}</span>
                  <StatusBadge status={invoice.status} />
                </span>
              }
              description={`Issued on ${formatDate(invoice.createdAt)}${
                invoice.paidAt ? ` · Paid on ${formatDate(invoice.paidAt)}` : ""
              }`}
              actions={
                <>
                  <Button
                    variant="secondary"
                    onClick={() => window.print()}
                  >
                    <Printer
                      className="h-4 w-4 inline mr-1.5"
                      aria-hidden="true"
                    />
                    Print
                  </Button>
                  {invoice.status === "Unpaid" && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => setEditOpen(true)}
                      >
                        <Pencil
                          className="h-4 w-4 inline mr-1.5"
                          aria-hidden="true"
                        />
                        Edit
                      </Button>
                      <Button
                        variant="primary"
                        onClick={() => setConfirmPayOpen(true)}
                      >
                        <CheckCircle2
                          className="h-4 w-4 inline mr-1.5"
                          aria-hidden="true"
                        />
                        Mark as Paid
                      </Button>
                    </>
                  )}
                  <Button
                    variant="secondary"
                    className="text-danger-text hover:bg-danger-bg hover:border-danger-border"
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    <Trash2
                      className="h-4 w-4 inline mr-1.5"
                      aria-hidden="true"
                    />
                    Delete
                  </Button>
                </>
              }
            />

            {/* Print-Style Invoice Sheet Card */}
            <Card className="print-sheet p-6 sm:p-10 space-y-8">
              {/* Invoice Header: Brand Mark & Metadata */}
              <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-center gap-3">
                  <Image
                    src="/logo.png"
                    alt="Kabani Billing"
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-lg object-cover shadow-sm"
                  />
                  <div>
                    <p className="text-lg font-bold tracking-tight text-ink">
                      Kabani Billing
                    </p>
                    <p className="text-xs text-muted">Mini Billing System</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3 sm:text-right">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted">
                      Invoice #
                    </p>
                    <p className="mt-0.5 font-semibold text-ink tabular-nums">
                      {invoice.invoiceNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted">
                      Issued Date
                    </p>
                    <p className="mt-0.5 font-medium text-ink tabular-nums">
                      {formatDate(invoice.createdAt)}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted">
                      Payment Status
                    </p>
                    <p
                      className={[
                        "mt-0.5 font-semibold",
                        invoice.status === "Paid"
                          ? "text-paid-text"
                          : "text-unpaid-text",
                      ].join(" ")}
                    >
                      {invoice.status}
                    </p>
                  </div>
                </div>
              </div>

              {/* Two-Column Billed To & Payment Summary */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Billed To
                  </h2>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-4 space-y-1 text-sm">
                    <p className="text-base font-semibold text-ink">
                      {invoice.customer?.name || "—"}
                    </p>
                    <p className="text-muted">{invoice.customer?.email || "—"}</p>
                    {invoice.customer?.phone && (
                      <p className="text-muted tabular-nums">
                        {invoice.customer.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Payment Summary
                  </h2>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted">Status</span>
                      <StatusBadge status={invoice.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted">Line Items</span>
                      <span className="font-medium text-ink tabular-nums">
                        {invoice.items?.length || 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-2.5">
                      <span className="font-medium text-ink">Total Amount</span>
                      <span className="text-base font-bold text-ink tabular-nums">
                        {formatMoneyFromCents(invoice.totalAmountCents)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <section aria-labelledby="line-items-heading" className="space-y-3">
                <h2
                  id="line-items-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-muted"
                >
                  Line Items
                </h2>
                <DataTable
                  columns={itemColumns}
                  data={(invoice.items || []).map((item, idx) => ({
                    ...item,
                    _rowId: `${idx}-${item.description}`,
                  }))}
                  keyField="_rowId"
                  caption="Invoice line items"
                />
              </section>

              {/* Aligned Totals Footer */}
              <div className="flex flex-col border-t border-border pt-6 sm:flex-row sm:justify-end">
                <div className="w-full space-y-3 sm:w-80">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">Subtotal</span>
                    <span className="font-medium text-ink tabular-nums">
                      {formatMoneyFromCents(invoice.totalAmountCents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-base font-semibold text-ink">
                      {invoice.status === "Paid" ? "Total Paid" : "Total Amount Due"}
                    </span>
                    <span className="text-xl font-bold text-ink tabular-nums">
                      {formatMoneyFromCents(invoice.totalAmountCents)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <InvoiceFormModal
              open={editOpen}
              onClose={() => setEditOpen(false)}
              invoice={invoice}
              onSubmit={handleUpdateInvoice}
              submitting={saving}
            />

            <ConfirmDialog
              open={confirmPayOpen}
              onClose={() => setConfirmPayOpen(false)}
              onConfirm={handleConfirmPay}
              loading={paying}
              title={`Mark ${invoice.invoiceNumber} as Paid?`}
              description={`Once ${invoice.invoiceNumber} (${formatMoneyFromCents(
                invoice.totalAmountCents
              )}) is marked as Paid, it can no longer be edited. Confirm payment?`}
              confirmLabel="Confirm Payment"
              cancelLabel="Keep Unpaid"
            />

            <ConfirmDialog
              open={confirmDeleteOpen}
              onClose={() => setConfirmDeleteOpen(false)}
              onConfirm={handleConfirmDelete}
              loading={deleting}
              variant="danger"
              title={`Delete ${invoice.invoiceNumber}?`}
              description={`This will permanently delete ${invoice.invoiceNumber} (${formatMoneyFromCents(
                invoice.totalAmountCents
              )}). This action cannot be undone.`}
              confirmLabel="Delete Invoice"
              cancelLabel="Cancel"
            />
          </>
        )}
      </div>
    </ProtectedShell>
  );
}
