import invoiceService from "../services/invoice.service.js";
import { asyncWrapper } from "../utils/asyncWrapper.js";

export const listInvoices = asyncWrapper(async (req, res) => {
  const result = await invoiceService.list(req.user.userId, req.query.status);
  res.status(200).json(result);
});

export const getInvoice = asyncWrapper(async (req, res) => {
  const result = await invoiceService.getById(req.user.userId, req.params.id);
  res.status(200).json(result);
});

export const createInvoice = asyncWrapper(async (req, res) => {
  const result = await invoiceService.create(req.user.userId, req.body);
  res.status(201).json(result);
});

export const updateInvoice = asyncWrapper(async (req, res) => {
  const result = await invoiceService.update(req.user.userId, req.params.id, req.body);
  res.status(200).json(result);
});

export const markInvoicePaid = asyncWrapper(async (req, res) => {
  const result = await invoiceService.markAsPaid(req.user.userId, req.params.id);
  res.status(200).json(result);
});

export const deleteInvoice = asyncWrapper(async (req, res) => {
  const result = await invoiceService.remove(req.user.userId, req.params.id);
  res.status(200).json(result);
});
