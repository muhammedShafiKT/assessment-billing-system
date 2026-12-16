"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";

/**
 * Protects authenticated pages, redirects unauthenticated visitors to /login,
 * and wires live notifications + user menu into AppShell.
 */
export function ProtectedShell({ children }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-bg p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-10 w-56" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-theme" />
            <Skeleton className="h-28 w-full rounded-theme" />
            <Skeleton className="h-28 w-full rounded-theme" />
            <Skeleton className="h-28 w-full rounded-theme" />
          </div>
          <Skeleton className="h-72 w-full rounded-theme" />
        </div>
      </div>
    );
  }

  const handleSignOut = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <AppShell
      user={user}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={markAsRead}
      onMarkAllNotificationsRead={markAllAsRead}
      onSignOut={handleSignOut}
    >
      {children}
    </AppShell>
  );
}
