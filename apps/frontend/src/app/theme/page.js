"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Plus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
  StatusBadge,
  Toast,
  ToastContainer,
} from "@/components/ui";
import { formatDate, formatMoneyFromCents } from "@/lib/formatters";

const SAMPLE_INVOICES = [
  {
    _id: "inv-1",
    invoiceNumber: "INV-001",
    customer: { name: "Acme Studio", email: "billing@acmestudio.io" },
    totalAmountCents: 185000,
    status: "Paid",
    createdAt: "2026-12-10T10:00:00Z",
  },
  {
    _id: "inv-2",
    invoiceNumber: "INV-002",
    customer: { name: "Northstar Logistics", email: "ap@northstar.co" },
    totalAmountCents: 74950,
    status: "Unpaid",
    createdAt: "2026-12-14T14:30:00Z",
  },
  {
    _id: "inv-3",
    invoiceNumber: "INV-003",
    customer: { name: "Greenleaf Retail", email: "finance@greenleaf.com" },
    totalAmountCents: 42000,
    status: "Unpaid",
    createdAt: "2026-12-16T09:15:00Z",
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    _id: "notif-1",
    title: "Invoice created successfully",
    message: "INV-003 for Greenleaf Retail ($420.00)",
    isRead: false,
  },
  {
    _id: "notif-2",
    title: "Invoice created successfully",
    message: "INV-002 for Northstar Logistics ($749.50)",
    isRead: true,
  },
];

export default function ThemePreviewPage() {
  const [tableState, setTableState] = useState("ready");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState([]);
  const [customerEmail, setCustomerEmail] = useState("billing@acmestudio.io");
  const [selectedCustomer, setSelectedCustomer] = useState("cust-1");

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const pushToast = (toast) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  };

  const simulateRealtimeNotification = () => {
    const newItem = {
      _id: `notif-${Date.now()}`,
      title: "Invoice created successfully",
      message: "INV-004 for Bluewave Labs ($1,290.00)",
      isRead: false,
    };
    setNotifications((prev) => [newItem, ...prev]);
    pushToast({
      variant: "info",
      title: newItem.title,
      message: newItem.message,
      meta: "INV-004 · Just now",
    });
  };

  const handleConfirmPay = () => {
    setConfirmLoading(true);
    setTimeout(() => {
      setConfirmLoading(false);
      setConfirmOpen(false);
      pushToast({
        variant: "success",
        title: "Invoice marked as Paid",
        message: "INV-002 status updated and locked from edits.",
      });
    }, 700);
  };

  const invoiceColumns = [
    {
      key: "invoiceNumber",
      header: "Invoice",
      render: (row) => (
        <span className="font-semibold text-ink">{row.invoiceNumber}</span>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.customer.name}</p>
          <p className="text-xs text-muted">{row.customer.email}</p>
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Issued",
      render: (row) => <span className="text-muted">{formatDate(row.createdAt)}</span>,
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
        <div className="inline-flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={row.status === "Paid"}
            title={
              row.status === "Paid"
                ? "Paid invoices cannot be edited"
                : "Edit unpaid invoice"
            }
          >
            Edit
          </Button>
          {row.status === "Unpaid" && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setConfirmOpen(true)}
            >
              Mark Paid
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell
      activePath="/dashboard"
      user={{ name: "Demo User", email: "demo@kabanitech.com" }}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={(id) =>
        setNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
        )
      }
      onMarkAllNotificationsRead={() =>
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      }
      onSignOut={() =>
        pushToast({
          variant: "info",
          title: "Sign out clicked",
          message: "Preview shell sign-out handler triggered.",
        })
      }
    >
      <div className="space-y-8">
        {/* Page Header */}
        <PageHeader
          title="Design System & Component Preview"
          description="Fintech theme tokens, responsive shell, and base UI components for the Mini Billing System."
          actions={
            <>
              <Button variant="secondary" onClick={simulateRealtimeNotification}>
                Trigger notification:new
              </Button>
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4 inline mr-1.5" aria-hidden="true" />
                Open Modal
              </Button>
            </>
          }
        />

        {/* Dashboard 4 Stat Cards */}
        <section aria-labelledby="stats-heading" className="space-y-3">
          <h2 id="stats-heading" className="text-sm font-semibold uppercase tracking-wider text-muted">
            Dashboard KPIs (StatCard)
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Invoices"
              value="24"
              hint="18 Paid · 6 Unpaid"
              icon={FileText}
              tone="neutral"
            />
            <StatCard
              label="Total Billed"
              value={formatMoneyFromCents(1248500)}
              hint="Calculated in integer cents"
              icon={DollarSign}
              tone="neutral"
            />
            <StatCard
              label="Paid Amount"
              value={formatMoneyFromCents(986000)}
              hint="Settled invoices"
              icon={CheckCircle2}
              tone="paid"
            />
            <StatCard
              label="Unpaid Amount"
              value={formatMoneyFromCents(262500)}
              hint="Awaiting payment"
              icon={Clock}
              tone="unpaid"
            />
          </div>
        </section>

        {/* Buttons & Status Badges */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Buttons"
              description="Primary, secondary, danger, loading, and disabled states."
            />
            <CardBody className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="danger">Delete Item</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" loading>
                  Saving Invoice
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
                <Button size="sm" variant="primary">
                  Small
                </Button>
                <Button size="lg" variant="secondary">
                  Large
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Status Badges & Inline Toasts"
              description="Statuses always include clear text labels alongside color."
            />
            <CardBody className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status="Paid" />
                <StatusBadge status="Unpaid" />
                <StatusBadge status="Overdue" />
                <StatusBadge status="Draft" />
              </div>
              <div className="space-y-2">
                <Toast
                  variant="info"
                  title="Invoice created successfully"
                  message="INV-003 · Just now"
                />
                <Toast
                  variant="error"
                  title="Validation failed"
                  message="Paid invoices cannot be edited."
                />
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Form Controls */}
        <Card>
          <CardHeader
            title="Accessible Form Controls"
            description="Customer & invoice form inputs with visible labels, helper text, and error states."
          />
          <CardBody>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Customer Name"
                placeholder="e.g. Acme Studio"
                defaultValue="Acme Studio"
                required
              />
              <Input
                label="Customer Email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                helperText="Used on invoices and billing records."
                required
              />
              <Input
                label="Phone Number (Optional)"
                type="tel"
                placeholder="+1 (555) 234-5678"
              />
              <Select
                label="Select Customer"
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                required
                options={[
                  { value: "cust-1", label: "Acme Studio (billing@acmestudio.io)" },
                  { value: "cust-2", label: "Northstar Logistics (ap@northstar.co)" },
                  { value: "cust-3", label: "Greenleaf Retail (finance@greenleaf.com)" },
                ]}
              />
              <Input
                label="Unit Price (Error Example)"
                defaultValue="-12.50"
                error="Unit price must be a non-negative number with up to 2 decimals."
              />
              <Select
                label="Filter Status (Error Example)"
                defaultValue=""
                error="Please choose an invoice status."
                options={[
                  { value: "Unpaid", label: "Unpaid" },
                  { value: "Paid", label: "Paid" },
                ]}
              />
            </div>
          </CardBody>
          <CardFooter className="flex items-center justify-end gap-2">
            <Button variant="secondary">Cancel</Button>
            <Button variant="primary">Save Customer</Button>
          </CardFooter>
        </Card>

        {/* DataTable with State Switcher */}
        <section aria-labelledby="table-heading" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="table-heading" className="text-base font-semibold text-ink">
                DataTable (Desktop Table &amp; Mobile Cards)
              </h2>
              <p className="text-sm text-muted">
                Toggle states below or resize the viewport to preview mobile card stacking.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {["ready", "loading", "empty", "error"].map((state) => (
                <Button
                  key={state}
                  size="sm"
                  variant={tableState === state ? "primary" : "secondary"}
                  onClick={() => setTableState(state)}
                >
                  {state.charAt(0).toUpperCase() + state.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          <DataTable
            columns={invoiceColumns}
            data={tableState === "empty" ? [] : SAMPLE_INVOICES}
            loading={tableState === "loading"}
            error={
              tableState === "error"
                ? "Could not reach the billing gateway. Check your connection."
                : null
            }
            onRetry={() => setTableState("ready")}
            emptyTitle="No invoices yet"
            emptyDescription="Create your first invoice to start tracking billed and paid totals."
            emptyAction={
              <Button size="sm" onClick={() => setTableState("ready")}>
                Restore sample rows
              </Button>
            }
            caption="Sample invoices table"
          />
        </section>

        {/* Skeleton & EmptyState Standalone */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Skeleton Placeholders"
              description="Used while dashboard or detail views fetch data."
            />
            <CardBody className="space-y-3">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-20 w-full" />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="EmptyState"
              description="Shown when lists such as Customers have no records."
            />
            <EmptyState
              icon={Users}
              title="No customers added yet"
              description="Add a customer with their name, email, and optional phone to create invoices."
              action={<Button size="sm">Add Customer</Button>}
            />
          </Card>
        </div>
      </div>

      {/* Interactive Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Customer"
        description="Customers require a name and email; phone is optional."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                pushToast({
                  variant: "success",
                  title: "Modal submitted",
                  message: "Sample modal form closed cleanly.",
                });
              }}
            >
              Save Customer
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Name" placeholder="Acme Studio" required />
          <Input label="Email" type="email" placeholder="billing@acmestudio.io" required />
          <Input label="Phone (Optional)" type="tel" placeholder="+1 555 0192" />
        </div>
      </Modal>

      {/* Interactive ConfirmDialog */}
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmPay}
        loading={confirmLoading}
        title="Mark INV-002 as Paid?"
        description="Once an invoice is marked as Paid, it can no longer be edited. Are you sure you want to confirm payment of $749.50?"
        confirmLabel="Confirm Payment"
        cancelLabel="Keep Unpaid"
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }
      />
    </AppShell>
  );
}
