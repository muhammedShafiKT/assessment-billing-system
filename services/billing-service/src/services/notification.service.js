import mongoose from "mongoose";
import Notification from "../models/notification.model.js";
import { createError } from "../utils/appError.js";

const notificationService = {
  list: async (userId, limit = 20) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(safeLimit),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    return { notifications, unreadCount };
  },

  markAsRead: async (userId, notificationId) => {
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      throw createError("Invalid notification ID", 400);
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      throw createError("Notification not found", 404);
    }

    return {
      message: "Notification marked as read",
      notification,
    };
  },

  markAllAsRead: async (userId) => {
    await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    return { message: "All notifications marked as read" };
  },
};

export default notificationService;
