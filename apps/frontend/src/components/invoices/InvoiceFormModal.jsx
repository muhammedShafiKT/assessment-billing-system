"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Plus, Trash2, UserPlus, X } from "lucide-react";
import { Button, Input, Modal, Select } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { customersApi } from "@/lib/api";
import { formatMoneyFromCents } from "@/lib/formatters";

const EMPTY_ITEM = { description: "", quantity: "1", unitPrice: "" };
const EMPTY_NEW_CUSTOMER = { name: "", email: "", phone: "" };
const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function previewLineTotalCents(quantityStr, unitPriceStr) {
  const q = String(quantityStr ?? "").trim();
  const p = String(unitPriceStr ?? "").trim();
  if (!DECIMAL_2_REGEX.test(q) || !DECIMAL_2_REGEX.test(p)) return 0;

  const [qw, qf = ""] = q.split(".");
  const [pw, pf = ""] = p.split(".");
  const qtyScaled = Number(qw) * 100 + Number(qf.padEnd(2, "0"));
  const priceCents = Number(pw) * 100 + Number(pf.padEnd(2, "0"));
  if (qtyScaled <= 0) return 0;

  return Math.round((qtyScaled * priceCents) / 100);
}

/**
 * Shared modal for creating a new invoice or editing an unpaid invoice.
 */
export function InvoiceFormModal({
  open,
  onClose,
  invoice = null,
  onSubmit,
  submitting = false,
}) {
  const { showToast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [customerError, setCustomerError] = useState("");
  const [itemErrors, setItemErrors] = useState([]);
  const [formError, setFormError] = useState("");

  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ ...EMPTY_NEW_CUSTOMER });
  const [newCustomerErrors, setNewCustomerErrors] = useState({});
  const [newCustomerApiError, setNewCustomerApiError] = useState("");
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  useEffect(() => {
    if (!open) return;

    setFormError("");
    setCustomerError("");
    setItemErrors([]);
    setShowNewCustomer(false);
    setNewCustomer({ ...EMPTY_NEW_CUSTOMER });
    setNewCustomerErrors({});
    setNewCustomerApiError("");

    if (invoice) {
      setCustomerId(invoice.customer?._id || invoice.customer || "");
      setItems(
        (invoice.items || []).map((item) => ({
          description: item.description || "",
          quantity: String(item.quantity ?? "1"),
          unitPrice:
            typeof item.unitPrice === "number"
              ? item.unitPrice.toFixed(2)
              : String(item.unitPrice ?? ""),
        }))
      );
    } else {
      setCustomerId("");
      setItems([{ ...EMPTY_ITEM }]);
    }

    let cancelled = false;
    setLoadingCustomers(true);
    customersApi
      .list()
      .then((data) => {
        if (!cancelled) {
          const list = data.customers || [];
          setCustomers(list);
          if (!invoice && list.length === 0) {
            setShowNewCustomer(true);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFormError(err.message || "Failed to load customers");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCustomers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, invoice]);

  const updateItem = (index, field, value) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  };

  const removeItem = (index) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
    setItemErrors((prev) => prev.filter((_, idx) => idx !== index));
  };

  const totalPreviewCents = items.reduce(
    (sum, item) => sum + previewLineTotalCents(item.quantity, item.unitPrice),
    0
  );

  const validateNewCustomer = () => {
    const errors = {};
    if (!newCustomer.name.trim()) {
      errors.name = "Customer name is required";
    }
    if (!newCustomer.email.trim() || !EMAIL_REGEX.test(newCustomer.email.trim())) {
      errors.email = "A valid email address is required";
    }
    setNewCustomerErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const createInlineCustomer = async () => {
    setNewCustomerApiError("");
    if (!validateNewCustomer()) return null;

    setCreatingCustomer(true);
    try {
      const payload = {
        name: newCustomer.name.trim(),
        email: newCustomer.email.trim(),
        phone: newCustomer.phone.trim(),
      };
      const res = await customersApi.create(payload);
      const created = res.customer;

      setCustomers((prev) => [created, ...prev]);
      setCustomerId(created._id);
      setCustomerError("");
      setShowNewCustomer(false);
      setNewCustomer({ ...EMPTY_NEW_CUSTOMER });
      setNewCustomerErrors({});

      showToast({
        variant: "success",
        title: "Customer added",
        message: `${created.name} was created and selected.`,
      });

      return created;
    } catch (err) {
      setNewCustomerApiError(err.message || "Failed to create customer");
      return null;
    } finally {
      setCreatingCustomer(false);
    }
  };

  const openInlineCustomerForm = () => {
    setCustomerError("");
    setNewCustomerErrors({});
    setNewCustomerApiError("");
    setShowNewCustomer(true);
  };

  const cancelInlineCustomerForm = () => {
    setShowNewCustomer(false);
    setNewCustomer({ ...EMPTY_NEW_CUSTOMER });
    setNewCustomerErrors({});
    setNewCustomerApiError("");
  };

  const validateItems = () => {
    let valid = true;

    const errors = items.map((item) => {
      const rowErr = {};
      if (!item.description.trim()) {
        rowErr.description = "Required";
        valid = false;
      }

      const qtyStr = String(item.quantity).trim();
      if (!DECIMAL_2_REGEX.test(qtyStr) || Number(qtyStr) <= 0) {
        rowErr.quantity = "Must be > 0";
        valid = false;
      }

      const priceStr = String(item.unitPrice).trim();
      if (!DECIMAL_2_REGEX.test(priceStr)) {
        rowErr.unitPrice = "Valid amount (e.g. 49.99)";
        valid = false;
      }

      return rowErr;
    });

    setItemErrors(errors);
    return valid;
  };

  const validate = () => {
    let valid = true;

    if (showNewCustomer) {
      if (!validateNewCustomer()) {
        valid = false;
      }
    } else if (!customerId) {
      setCustomerError("Please select a customer");
      valid = false;
    } else {
      setCustomerError("");
    }

    if (!validateItems()) {
      valid = false;
    }

    return valid;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    let resolvedCustomerId = customerId;
    if (showNewCustomer) {
      const created = await createInlineCustomer();
      if (!created) return;
      resolvedCustomerId = created._id;
    }

    const payload = {
      customerId: resolvedCustomerId,
      items: items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPrice: item.unitPrice.trim(),
      })),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setFormError(err.message || "Failed to save invoice");
    }
  };

  const isBusy = submitting || creatingCustomer;

  return (
    <Modal
      open={open}
      onClose={() => !isBusy && onClose()}
      size="lg"
      title={invoice ? `Edit ${invoice.invoiceNumber}` : "Create Invoice"}
      description="Line totals and invoice totals are calculated securely on the backend."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="invoice-form"
            variant="primary"
            loading={isBusy}
            disabled={loadingCustomers || (customers.length === 0 && !showNewCustomer)}
          >
            {invoice ? "Save Changes" : "Create Invoice"}
          </Button>
        </>
      }
    >
      <form id="invoice-form" onSubmit={handleSubmit} noValidate className="space-y-6">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. Customer Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">
              Customer <span className="text-danger" aria-hidden="true">*</span>
            </span>
            {!loadingCustomers && !showNewCustomer && (
              <button
                type="button"
                onClick={openInlineCustomerForm}
                disabled={isBusy}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                New Customer
              </button>
            )}
            {showNewCustomer && customers.length > 0 && (
              <button
                type="button"
                onClick={cancelInlineCustomerForm}
                disabled={isBusy}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Select existing
              </button>
            )}
          </div>

          {showNewCustomer ? (
            <div className="rounded-lg border border-border bg-surface-subtle/70 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink">
                  New Customer Details
                </span>
                <span className="text-xs text-muted">
                  {customers.length === 0
                    ? "Create your first customer"
                    : "Saved directly to workspace"}
                </span>
              </div>

              {newCustomerApiError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-xs text-danger-text"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{newCustomerApiError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Name"
                  placeholder="Acme Corporation"
                  value={newCustomer.name}
                  onChange={(e) => {
                    setNewCustomer((prev) => ({ ...prev, name: e.target.value }));
                    if (newCustomerErrors.name) {
                      setNewCustomerErrors((prev) => ({ ...prev, name: "" }));
                    }
                  }}
                  error={newCustomerErrors.name}
                  disabled={isBusy}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="billing@acme.com"
                  value={newCustomer.email}
                  onChange={(e) => {
                    setNewCustomer((prev) => ({ ...prev, email: e.target.value }));
                    if (newCustomerErrors.email) {
                      setNewCustomerErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  error={newCustomerErrors.email}
                  disabled={isBusy}
                  required
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Phone"
                    type="tel"
                    placeholder="+1 (555) 010-2000"
                    value={newCustomer.phone}
                    onChange={(e) =>
                      setNewCustomer((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    disabled={isBusy}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {customers.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={cancelInlineCustomerForm}
                    disabled={isBusy}
                  >
                    Cancel
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  loading={creatingCustomer}
                  disabled={submitting}
                  onClick={createInlineCustomer}
                >
                  <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                  Save Customer
                </Button>
              </div>
            </div>
          ) : (
            <Select
              aria-label="Customer"
              required
              disabled={loadingCustomers || isBusy}
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                if (customerError) setCustomerError("");
              }}
              error={customerError}
              placeholder={
                loadingCustomers ? "Loading customers..." : "Select a customer"
              }
              options={customers.map((c) => ({
                value: c._id,
                label: `${c.name} (${c.email})`,
              }))}
            />
          )}
        </div>

        {/* 2. Line Items Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink">Line Items</span>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Item
            </button>
          </div>

          <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-1 text-xs font-medium text-muted">
            <div className="col-span-5">
              Description <span className="text-danger">*</span>
            </div>
            <div className="col-span-2">
              Quantity <span className="text-danger">*</span>
            </div>
            <div className="col-span-2">
              Unit Price ($) <span className="text-danger">*</span>
            </div>
            <div className="col-span-2 text-right">Line Total</div>
            <div className="col-span-1" />
          </div>

          <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
            {items.map((item, idx) => {
              const rowErr = itemErrors[idx] || {};
              const rowCents = previewLineTotalCents(item.quantity, item.unitPrice);

              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface-subtle/50 p-3 sm:grid-cols-12 sm:items-start sm:border-0 sm:bg-transparent sm:p-0"
                >
                  <div className="sm:col-span-5">
                    <span className="mb-1 block text-xs font-medium text-muted sm:hidden">
                      Description *
                    </span>
                    <Input
                      aria-label={`Line item ${idx + 1} description`}
                      placeholder="Web development"
                      value={item.description}
                      onChange={(e) =>
                        updateItem(idx, "description", e.target.value)
                      }
                      error={rowErr.description}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:contents">
                    <div className="sm:col-span-2">
                      <span className="mb-1 block text-xs font-medium text-muted sm:hidden">
                        Quantity *
                      </span>
                      <Input
                        aria-label={`Line item ${idx + 1} quantity`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        className="tabular-nums"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(idx, "quantity", e.target.value)
                        }
                        error={rowErr.quantity}
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <span className="mb-1 block text-xs font-medium text-muted sm:hidden">
                        Unit Price ($) *
                      </span>
                      <Input
                        aria-label={`Line item ${idx + 1} unit price`}
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        className="tabular-nums"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(idx, "unitPrice", e.target.value)
                        }
                        error={rowErr.unitPrice}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:contents">
                    <div className="sm:col-span-2 sm:flex sm:h-10 sm:items-center sm:justify-end">
                      <span className="text-xs text-muted sm:hidden">Total: </span>
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatMoneyFromCents(rowCents)}
                      </span>
                    </div>
                    <div className="sm:col-span-1 sm:flex sm:h-10 sm:items-center sm:justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={items.length <= 1}
                        aria-label={`Remove line item ${idx + 1}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-bg hover:text-danger-text disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-muted disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Totals Summary Strip */}
        <div className="rounded-lg border border-border bg-surface-subtle/70 p-4 space-y-2">
          <div className="flex items-center justify-between text-sm text-muted">
            <span>Subtotal</span>
            <span className="font-medium text-ink tabular-nums">
              {formatMoneyFromCents(totalPreviewCents)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Tax</span>
            <span>Calculated on backend (0%)</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="text-sm font-semibold text-ink">Estimated Total</span>
            <span className="text-lg font-bold text-ink tabular-nums">
              {formatMoneyFromCents(totalPreviewCents)}
            </span>
          </div>
        </div>
      </form>
    </Modal>
  );
}
