"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { io } from "socket.io-client";
import { notificationsApi } from "@/lib/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await notificationsApi.list(20);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient fetch errors on initial load
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();

    const socket = io(SOCKET_URL, {
      auth: token ? { token } : undefined,
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socket.on("notification:new", (payload) => {
      if (!payload) return;

      setNotifications((prev) => {
        const alreadyExists = prev.some(
          (item) =>
            (payload._id && item._id === payload._id) ||
            (payload.invoiceId && item.invoiceId === payload.invoiceId)
        );
        if (alreadyExists) return prev;
        return [payload, ...prev].slice(0, 20);
      });

      setUnreadCount((prev) => prev + 1);

      showToast({
        variant: "info",
        title: payload.title || "Invoice created successfully",
        message: payload.message,
        meta: payload.invoiceNumber ? `${payload.invoiceNumber} · Just now` : "Just now",
      });
    });

    socket.on("connect_error", (err) => {
      console.warn("Socket.IO connection warning:", err.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [user, token, fetchNotifications, showToast]);

  const markAsRead = useCallback(async (id) => {
    let wasUnread = false;
    setNotifications((prev) =>
      prev.map((item) => {
        if (item._id === id && !item.isRead) {
          wasUnread = true;
          return { ...item, isRead: true };
        }
        return item;
      })
    );
    if (wasUnread) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await notificationsApi.markRead(id);
    } catch {
      fetchNotifications();
    }
  }, [fetchNotifications]);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);

    try {
      await notificationsApi.markAllRead();
    } catch {
      fetchNotifications();
    }
  }, [fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications: fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return ctx;
}
