"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  PageHeader,
} from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { customersApi } from "@/lib/api";
import { formatDate } from "@/lib/formatters";

const INITIAL_FORM = { name: "", email: "", phone: "" };

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CustomersPage() {
  const { showToast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCustomers = useCallback(async (searchValue = "") => {
    setLoading(true);
    setError(null);
    try {
      const data = await customersApi.list(searchValue);
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, loadCustomers]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setSubmitError("");
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
    });
    setFieldErrors({});
    setSubmitError("");
    setModalOpen(true);
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) {
      errors.name = "Customer name is required";
    }
    if (
      !form.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors.email = "A valid email address is required";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    setSubmitting(true);
    try {
      if (editingCustomer) {
        await customersApi.update(editingCustomer._id, payload);
        showToast({
          variant: "success",
          title: "Customer updated",
          message: `${payload.name} was updated successfully.`,
        });
      } else {
        await customersApi.create(payload);
        showToast({
          variant: "success",
          title: "Customer added",
          message: `${payload.name} is ready for invoicing.`,
        });
      }
      setModalOpen(false);
      await loadCustomers(search);
    } catch (err) {
      setSubmitError(err.message || "Failed to save customer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customersApi.remove(deleteTarget._id);
      showToast({
        variant: "success",
        title: "Customer deleted",
        message: `${deleteTarget.name} was removed.`,
      });
      setDeleteTarget(null);
      await loadCustomers(search);
    } catch (err) {
      showToast({
        variant: "error",
        title: "Could not delete customer",
        message: err.message || "Failed to delete customer",
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <div className="flex items-center gap-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary"
            aria-hidden="true"
          >
            {getInitials(row.name)}
          </span>
          <span className="font-semibold text-ink">{row.name}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      render: (row) => <span className="text-muted">{row.email}</span>,
    },
    {
      key: "phone",
      header: "Phone",
      render: (row) => (
        <span className="text-muted tabular-nums">
          {row.phone ? row.phone : "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Added",
      render: (row) => (
        <span className="text-muted tabular-nums">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => openEditModal(row)}
          >
            <Pencil className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="text-danger-text hover:bg-danger-bg hover:border-danger-border"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-3.5 w-3.5 inline mr-1.5" aria-hidden="true" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <ProtectedShell>
      <div className="space-y-6">
        <PageHeader
          title="Customers"
          description="Add, search, and maintain your customer billing directory."
          actions={
            <Button variant="primary" onClick={openCreateModal}>
              <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
              Add Customer
            </Button>
          }
        />

        <div className="max-w-md">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search customers by name or email"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          error={error}
          onRetry={() => loadCustomers(search)}
          emptyTitle={search.trim() ? "No matching customers" : "No customers yet"}
          emptyDescription={
            search.trim()
              ? "Try a different name or email search."
              : "Add your first customer with a name and email to start invoicing."
          }
          emptyAction={
            search.trim() ? (
              <Button size="sm" variant="secondary" onClick={() => setSearch("")}>
                Clear search
              </Button>
            ) : (
              <Button size="sm" onClick={openCreateModal}>
                Add Customer
              </Button>
            )
          }
          caption="Customers list"
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title={editingCustomer ? "Edit Customer" : "Add Customer"}
        description="Name and email are required; phone number is optional."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="customer-form"
              variant="primary"
              loading={submitting}
            >
              {editingCustomer ? "Save Changes" : "Add Customer"}
            </Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} noValidate className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <Input
            label="Full Name"
            placeholder="Acme Corporation"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            error={fieldErrors.name}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="billing@acmecorp.io"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            error={fieldErrors.email}
            required
          />
          <Input
            label="Phone Number (Optional)"
            type="tel"
            placeholder="+1 (555) 010-2000"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        variant="danger"
        title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete customer?"}
        description={
          deleteTarget
            ? `This will permanently delete ${deleteTarget.name} (${deleteTarget.email}). Customers with existing invoices cannot be deleted until their invoices are removed.`
            : ""
        }
        confirmLabel="Delete Customer"
        cancelLabel="Cancel"
      />
    </ProtectedShell>
  );
}
