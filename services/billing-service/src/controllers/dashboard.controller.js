import dashboardService from "../services/dashboard.service.js";
import { asyncWrapper } from "../utils/asyncWrapper.js";

export const getDashboardSummary = asyncWrapper(async (req, res) => {
  const result = await dashboardService.getSummary(req.user.userId);
  res.status(200).json(result);
});
