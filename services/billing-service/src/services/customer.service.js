import mongoose from "mongoose";
import Customer from "../models/customer.model.js";
import Invoice from "../models/invoice.model.js";
import { createError } from "../utils/appError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function validateCustomerPayload(body = {}) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";

  if (!name) {
    throw createError("Customer name is required", 400);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw createError("A valid customer email is required", 400);
  }

  return { name, email, phone };
}

const customerService = {
  list: async (userId, search = "") => {
    const query = { userId };
    const trimmed = typeof search === "string" ? search.trim() : "";

    if (trimmed) {
      const regex = new RegExp(escapeRegex(trimmed), "i");
      query.$or = [{ name: regex }, { email: regex }];
    }

    const customers = await Customer.find(query).sort({ createdAt: -1 });
    return { customers };
  },

  getById: async (userId, customerId) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw createError("Invalid customer ID", 400);
    }

    const customer = await Customer.findOne({ _id: customerId, userId });
    if (!customer) {
      throw createError("Customer not found", 404);
    }

    return { customer };
  },

  create: async (userId, body) => {
    const { name, email, phone } = validateCustomerPayload(body);

    const existing = await Customer.findOne({ userId, email });
    if (existing) {
      throw createError("A customer with this email already exists", 409);
    }

    const customer = await Customer.create({
      userId,
      name,
      email,
      phone,
    });

    return {
      message: "Customer created successfully",
      customer,
    };
  },

  update: async (userId, customerId, body) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw createError("Invalid customer ID", 400);
    }

    const { name, email, phone } = validateCustomerPayload(body);

    const customer = await Customer.findOne({ _id: customerId, userId });
    if (!customer) {
      throw createError("Customer not found", 404);
    }

    if (email !== customer.email) {
      const duplicate = await Customer.findOne({
        userId,
        email,
        _id: { $ne: customerId },
      });
      if (duplicate) {
        throw createError("Another customer with this email already exists", 409);
      }
    }

    customer.name = name;
    customer.email = email;
    customer.phone = phone;
    await customer.save();

    return {
      message: "Customer updated successfully",
      customer,
    };
  },

  remove: async (userId, customerId) => {
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw createError("Invalid customer ID", 400);
    }

    const customer = await Customer.findOne({ _id: customerId, userId });
    if (!customer) {
      throw createError("Customer not found", 404);
    }

    const hasInvoices = await Invoice.exists({ userId, customerId });
    if (hasInvoices) {
      throw createError(
        "Cannot delete customer with existing invoices. Delete their invoices first.",
        409
      );
    }

    await customer.deleteOne();

    return {
      message: "Customer deleted successfully",
      customerId,
    };
  },
};

export default customerService;
