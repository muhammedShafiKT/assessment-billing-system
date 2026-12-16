"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { InvoiceFormModal } from "@/components/invoices/InvoiceFormModal";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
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
  const invoiceId = params?.id;
  const { showToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmPayOpen, setConfirmPayOpen] = useState(false);
  const [paying, setPaying] = useState(false);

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
      render: (row) => <span>{row.quantity}</span>,
    },
    {
      key: "unitPriceCents",
      header: "Unit Price",
      align: "right",
      render: (row) => <span>{formatMoneyFromCents(row.unitPriceCents)}</span>,
    },
    {
      key: "lineTotalCents",
      header: "Line Total",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-ink">
          {formatMoneyFromCents(row.lineTotalCents)}
        </span>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-6">
        <div>
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Invoices
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-40 w-full rounded-theme" />
            <Skeleton className="h-64 w-full rounded-theme" />
          </div>
        ) : error || !invoice ? (
          <Card className="p-8">
            <div role="alert" className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg border border-danger-border text-danger-text">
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
              title={invoice.invoiceNumber}
              description={`Issued on ${formatDate(invoice.createdAt)}${
                invoice.paidAt ? ` · Paid on ${formatDate(invoice.paidAt)}` : ""
              }`}
              actions={
                <>
                  <StatusBadge status={invoice.status} />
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
                </>
              }
            />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Card>
                <CardHeader title="Billed To" />
                <CardBody className="space-y-1 text-sm">
                  <p className="font-semibold text-ink">
                    {invoice.customer?.name || "—"}
                  </p>
                  <p className="text-muted">{invoice.customer?.email || "—"}</p>
                  {invoice.customer?.phone && (
                    <p className="text-muted">{invoice.customer.phone}</p>
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Summary" />
                <CardBody className="space-y-2 text-sm">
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
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="font-semibold text-ink">Total Amount</span>
                    <span className="text-lg font-semibold text-ink tabular-nums">
                      {formatMoneyFromCents(invoice.totalAmountCents)}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </div>

            <section aria-labelledby="line-items-heading" className="space-y-3">
              <h2
                id="line-items-heading"
                className="text-base font-semibold text-ink"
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
          </>
        )}
      </div>
    </ProtectedShell>
  );
}
