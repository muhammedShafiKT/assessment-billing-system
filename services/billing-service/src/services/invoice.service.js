import mongoose from "mongoose";
import Customer from "../models/customer.model.js";
import Invoice from "../models/invoice.model.js";
import Notification from "../models/notification.model.js";
import { getNextInvoiceNumber } from "../models/counter.model.js";
import { enqueueInvoiceCreatedNotification } from "../queues/notification.queue.js";
import { createError } from "../utils/appError.js";
import {
  centsToAmount,
  parseMoneyToCents,
  parseQuantityAndCalculateLineTotal,
} from "../utils/money.js";

function buildValidatedLineItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw createError("At least one line item is required", 400);
  }

  let totalAmountCents = 0;

  const items = rawItems.map((raw, index) => {
    const description =
      typeof raw?.description === "string" ? raw.description.trim() : "";

    if (!description) {
      throw createError(`Line item ${index + 1}: description is required`, 400);
    }

    const unitPriceCents = parseMoneyToCents(
      raw?.unitPrice,
      `Line item ${index + 1} unitPrice`
    );
    const { quantity, lineTotalCents } = parseQuantityAndCalculateLineTotal(
      raw?.quantity,
      unitPriceCents
    );

    totalAmountCents += lineTotalCents;
    if (!Number.isSafeInteger(totalAmountCents)) {
      throw createError("Invoice total exceeds safe numeric limit", 400);
    }

    return {
      description,
      quantity,
      unitPriceCents,
      lineTotalCents,
    };
  });

  return { items, totalAmountCents };
}

export function formatInvoice(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    _id: obj._id,
    userId: obj.userId,
    invoiceNumber: obj.invoiceNumber,
    customer: obj.customerId,
    status: obj.status,
    paidAt: obj.paidAt,
    totalAmountCents: obj.totalAmountCents,
    totalAmount: centsToAmount(obj.totalAmountCents),
    items: (obj.items || []).map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      unitPrice: centsToAmount(item.unitPriceCents),
      lineTotalCents: item.lineTotalCents,
      lineTotal: centsToAmount(item.lineTotalCents),
    })),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

async function assertCustomerOwnedByUser(userId, customerId) {
  if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
    throw createError("A valid customerId is required", 400);
  }

  const customer = await Customer.findOne({ _id: customerId, userId });
  if (!customer) {
    throw createError("Customer not found", 404);
  }
  return customer;
}

const invoiceService = {
  list: async (userId, statusFilter) => {
    const query = { userId };

    if (statusFilter) {
      if (!["Unpaid", "Paid"].includes(statusFilter)) {
        throw createError("status filter must be Unpaid or Paid", 400);
      }
      query.status = statusFilter;
    }

    const invoices = await Invoice.find(query)
      .populate("customerId", "name email phone")
      .sort({ createdAt: -1 });

    return { invoices: invoices.map(formatInvoice) };
  },

  getById: async (userId, invoiceId) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw createError("Invalid invoice ID", 400);
    }

    const invoice = await Invoice.findOne({ _id: invoiceId, userId }).populate(
      "customerId",
      "name email phone"
    );
    if (!invoice) {
      throw createError("Invoice not found", 404);
    }

    return { invoice: formatInvoice(invoice) };
  },

  create: async (userId, body = {}) => {
    const customer = await assertCustomerOwnedByUser(userId, body.customerId);
    const { items, totalAmountCents } = buildValidatedLineItems(body.items);
    const invoiceNumber = await getNextInvoiceNumber(userId);

    const invoice = await Invoice.create({
      userId,
      customerId: customer._id,
      invoiceNumber,
      items,
      totalAmountCents,
      status: "Unpaid",
    });

    await invoice.populate("customerId", "name email phone");

    try {
      await enqueueInvoiceCreatedNotification({
        userId: String(userId),
        invoiceId: String(invoice._id),
        invoiceNumber: invoice.invoiceNumber,
        customerName: customer.name,
        totalAmountCents: invoice.totalAmountCents,
        totalAmount: centsToAmount(invoice.totalAmountCents),
      });
    } catch (queueError) {
      console.error(
        `Failed to enqueue notification for ${invoice.invoiceNumber}:`,
        queueError.message
      );
    }

    return {
      message: "Invoice created successfully",
      invoice: formatInvoice(invoice),
    };
  },

  update: async (userId, invoiceId, body = {}) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw createError("Invalid invoice ID", 400);
    }

    const invoice = await Invoice.findOne({ _id: invoiceId, userId });
    if (!invoice) {
      throw createError("Invoice not found", 404);
    }

    if (invoice.status !== "Unpaid") {
      throw createError("Paid invoices cannot be edited", 400);
    }

    if (body.customerId !== undefined) {
      const customer = await assertCustomerOwnedByUser(userId, body.customerId);
      invoice.customerId = customer._id;
    }

    const { items, totalAmountCents } = buildValidatedLineItems(body.items);
    invoice.items = items;
    invoice.totalAmountCents = totalAmountCents;

    await invoice.save();
    await invoice.populate("customerId", "name email phone");

    return {
      message: "Invoice updated successfully",
      invoice: formatInvoice(invoice),
    };
  },

  markAsPaid: async (userId, invoiceId) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw createError("Invalid invoice ID", 400);
    }

    const invoice = await Invoice.findOne({ _id: invoiceId, userId }).populate(
      "customerId",
      "name email phone"
    );
    if (!invoice) {
      throw createError("Invoice not found", 404);
    }

    if (invoice.status === "Paid") {
      throw createError("Invoice is already marked as paid", 400);
    }

    invoice.status = "Paid";
    invoice.paidAt = new Date();
    await invoice.save();

    return {
      message: "Invoice marked as paid",
      invoice: formatInvoice(invoice),
    };
  },

  remove: async (userId, invoiceId) => {
    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw createError("Invalid invoice ID", 400);
    }

    const invoice = await Invoice.findOne({ _id: invoiceId, userId });
    if (!invoice) {
      throw createError("Invoice not found", 404);
    }

    await Promise.all([
      invoice.deleteOne(),
      Notification.deleteMany({ userId, invoiceId }),
    ]);

    return {
      message: "Invoice deleted successfully",
      invoiceId,
    };
  },
};

export default invoiceService;
