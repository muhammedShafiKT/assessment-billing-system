"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { Button, Input, Modal, Select } from "@/components/ui";
import { customersApi } from "@/lib/api";
import { formatMoneyFromCents } from "@/lib/formatters";

const EMPTY_ITEM = { description: "", quantity: "1", unitPrice: "" };
const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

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
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [customerError, setCustomerError] = useState("");
  const [itemErrors, setItemErrors] = useState([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;

    setFormError("");
    setCustomerError("");
    setItemErrors([]);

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
          setCustomers(data.customers || []);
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

  const validate = () => {
    let valid = true;

    if (!customerId) {
      setCustomerError("Please select a customer");
      valid = false;
    } else {
      setCustomerError("");
    }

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    const payload = {
      customerId,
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

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      size="lg"
      title={invoice ? `Edit ${invoice.invoiceNumber}` : "Create Invoice"}
      description="Line totals and invoice totals are calculated securely on the backend."
      footer={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <span className="text-muted">Estimated Total: </span>
            <span className="text-base font-semibold text-ink tabular-nums">
              {formatMoneyFromCents(totalPreviewCents)}
            </span>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="invoice-form"
              variant="primary"
              loading={submitting}
              disabled={customers.length === 0 && !loadingCustomers}
            >
              {invoice ? "Save Changes" : "Create Invoice"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="invoice-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <Select
            label="Customer"
            required
            disabled={loadingCustomers}
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            error={customerError}
            placeholder={
              loadingCustomers ? "Loading customers..." : "Select a customer"
            }
            options={customers.map((c) => ({
              value: c._id,
              label: `${c.name} (${c.email})`,
            }))}
          />
          {!loadingCustomers && customers.length === 0 && (
            <p className="mt-1.5 text-xs text-muted">
              No customers found yet.{" "}
              <Link
                href="/customers"
                className="font-semibold text-primary hover:text-primary-hover"
              >
                Add a customer first
              </Link>
              .
            </p>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink">Line Items</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={addItem}
            >
              <Plus className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
              Add Item
            </Button>
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item, idx) => {
              const rowErr = itemErrors[idx] || {};
              const rowCents = previewLineTotalCents(item.quantity, item.unitPrice);

              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-bg/60 p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <Input
                        label="Description"
                        placeholder="Web development"
                        value={item.description}
                        onChange={(e) =>
                          updateItem(idx, "description", e.target.value)
                        }
                        error={rowErr.description}
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        label="Quantity"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(idx, "quantity", e.target.value)
                        }
                        error={rowErr.quantity}
                        required
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        label="Unit Price ($)"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(idx, "unitPrice", e.target.value)
                        }
                        error={rowErr.unitPrice}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/70 pt-2 text-xs">
                    <span className="text-muted">
                      Line total:{" "}
                      <strong className="text-ink tabular-nums">
                        {formatMoneyFromCents(rowCents)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={items.length <= 1}
                      aria-label={`Remove line item ${idx + 1}`}
                      className="inline-flex items-center gap-1 font-medium text-danger-text hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
