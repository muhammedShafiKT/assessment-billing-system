import notificationService from "../services/notification.service.js";
import { asyncWrapper } from "../utils/asyncWrapper.js";

export const listNotifications = asyncWrapper(async (req, res) => {
  const result = await notificationService.list(req.user.userId, req.query.limit);
  res.status(200).json(result);
});

export const markNotificationRead = asyncWrapper(async (req, res) => {
  const result = await notificationService.markAsRead(req.user.userId, req.params.id);
  res.status(200).json(result);
});

export const markAllNotificationsRead = asyncWrapper(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user.userId);
  res.status(200).json(result);
});
