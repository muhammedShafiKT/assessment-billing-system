import authService from "../services/auth.service.js";
import { asyncWrapper } from "../utils/asyncWrapper.js";

export const register = asyncWrapper(async (req, res) => {
  const result = await authService.register(req, res);
  res.status(201).json(result);
});

export const login = asyncWrapper(async (req, res) => {
  const result = await authService.login(req, res);
  res.status(200).json(result);
});

export const refreshaccess = asyncWrapper(async (req, res) => {
  const result = await authService.refreshlogin(req, res);
  res.status(200).json(result);
});

export const getme = asyncWrapper(async (req, res) => {
  const result = await authService.getme(req, res);
  res.status(200).json(result);
});

export const updateName = asyncWrapper(async (req, res) => {
  const result = await authService.updateName(req, res);
  res.status(200).json(result);
});

export const logout = asyncWrapper(async (req, res) => {
  const result = await authService.logout(req, res);
  res.status(200).json(result);
});
