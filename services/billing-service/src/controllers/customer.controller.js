import customerService from "../services/customer.service.js";
import { asyncWrapper } from "../utils/asyncWrapper.js";

export const listCustomers = asyncWrapper(async (req, res) => {
  const result = await customerService.list(req.user.userId, req.query.search);
  res.status(200).json(result);
});

export const getCustomer = asyncWrapper(async (req, res) => {
  const result = await customerService.getById(req.user.userId, req.params.id);
  res.status(200).json(result);
});

export const createCustomer = asyncWrapper(async (req, res) => {
  const result = await customerService.create(req.user.userId, req.body);
  res.status(201).json(result);
});

export const updateCustomer = asyncWrapper(async (req, res) => {
  const result = await customerService.update(req.user.userId, req.params.id, req.body);
  res.status(200).json(result);
});

export const deleteCustomer = asyncWrapper(async (req, res) => {
  const result = await customerService.remove(req.user.userId, req.params.id);
  res.status(200).json(result);
});
