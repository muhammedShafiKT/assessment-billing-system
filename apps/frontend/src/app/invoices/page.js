"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, Pencil, Plus } from "lucide-react";
import { InvoiceFormModal } from "@/components/invoices/InvoiceFormModal";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
  ConfirmDialog,
  DataTable,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { invoicesApi } from "@/lib/api";
import { formatDate, formatMoneyFromCents } from "@/lib/formatters";

const STATUS_FILTERS = [
  { label: "All", value: "" },
  { label: "Unpaid", value: "Unpaid" },
  { label: "Paid", value: "Paid" },
];

function InvoicesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [invoices, setInvoices] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [savingInvoice, setSavingInvoice] = useState(false);

  const [payTarget, setPayTarget] = useState(null);
  const [paying, setPaying] = useState(false);

  const loadInvoices = useCallback(async (status = "") => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoicesApi.list(status);
      setInvoices(data.invoices || []);
    } catch (err) {
      setError(err.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices(statusFilter);
  }, [statusFilter, loadInvoices]);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingInvoice(null);
      setFormModalOpen(true);
      router.replace("/invoices");
    }
  }, [searchParams, router]);

  const openCreateModal = () => {
    setEditingInvoice(null);
    setFormModalOpen(true);
  };

  const openEditModal = (invoice) => {
    if (invoice.status === "Paid") return;
    setEditingInvoice(invoice);
    setFormModalOpen(true);
  };

  const handleSaveInvoice = async (payload) => {
    setSavingInvoice(true);
    try {
      if (editingInvoice) {
        const res = await invoicesApi.update(editingInvoice._id, payload);
        showToast({
          variant: "success",
          title: "Invoice updated",
          message: `${res.invoice.invoiceNumber} saved successfully.`,
        });
      } else {
        const res = await invoicesApi.create(payload);
        showToast({
          variant: "success",
          title: "Invoice created",
          message: `${res.invoice.invoiceNumber} created (${formatMoneyFromCents(
            res.invoice.totalAmountCents
          )}).`,
        });
      }
      setFormModalOpen(false);
      await loadInvoices(statusFilter);
    } finally {
      setSavingInvoice(false);
    }
  };

  const handleConfirmPay = async () => {
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await invoicesApi.markPaid(payTarget._id);
      showToast({
        variant: "success",
        title: "Invoice marked as Paid",
        message: `${res.invoice.invoiceNumber} has been marked Paid.`,
      });
      setPayTarget(null);
      await loadInvoices(statusFilter);
    } catch (err) {
      showToast({
        variant: "error",
        title: "Payment update failed",
        message: err.message || "Could not mark invoice as paid",
      });
    } finally {
      setPaying(false);
    }
  };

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
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-2">
          <Link href={`/invoices/${row._id}`}>
            <Button size="sm" variant="secondary">
              <Eye className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
              View
            </Button>
          </Link>
          <Button
            size="sm"
            variant="secondary"
            disabled={row.status === "Paid"}
            title={
              row.status === "Paid"
                ? "Paid invoices cannot be edited"
                : "Edit unpaid invoice"
            }
            onClick={() => openEditModal(row)}
          >
            <Pencil className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
            Edit
          </Button>
          {row.status === "Unpaid" && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setPayTarget(row)}
            >
              <CheckCircle2
                className="h-3.5 w-3.5 inline mr-1"
                aria-hidden="true"
              />
              Mark Paid
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-6">
        <PageHeader
          title="Invoices"
          description="Create invoices, manage unpaid line items, and record payments."
          actions={
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Create Invoice
            </Button>
          }
        />

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter invoices by status">
          {STATUS_FILTERS.map((filter) => (
            <Button
              key={filter.label}
              size="sm"
              variant={statusFilter === filter.value ? "primary" : "secondary"}
              onClick={() => setStatusFilter(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>

        <DataTable
          columns={columns}
          data={invoices}
          loading={loading}
          error={error}
          onRetry={() => loadInvoices(statusFilter)}
          emptyTitle={
            statusFilter
              ? `No ${statusFilter.toLowerCase()} invoices`
              : "No invoices yet"
          }
          emptyDescription={
            statusFilter
              ? "Try switching the status filter or create a new invoice."
              : "Create an invoice for one of your customers to get started."
          }
          emptyAction={
            statusFilter ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setStatusFilter("")}
              >
                Show all invoices
              </Button>
            ) : (
              <Button size="sm" onClick={openCreateModal}>
                Create Invoice
              </Button>
            )
          }
          caption="Invoices list"
        />
      </div>

      <InvoiceFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        invoice={editingInvoice}
        onSubmit={handleSaveInvoice}
        submitting={savingInvoice}
      />

      <ConfirmDialog
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        onConfirm={handleConfirmPay}
        loading={paying}
        title={
          payTarget
            ? `Mark ${payTarget.invoiceNumber} as Paid?`
            : "Mark invoice as Paid?"
        }
        description={
          payTarget
            ? `Once ${payTarget.invoiceNumber} (${formatMoneyFromCents(
                payTarget.totalAmountCents
              )}) is marked as Paid, it can no longer be edited. Confirm payment?`
            : ""
        }
        confirmLabel="Confirm Payment"
        cancelLabel="Keep Unpaid"
      />
    </ProtectedShell>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense>
      <InvoicesContent />
    </Suspense>
  );
}
