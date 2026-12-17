"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, User as UserIcon } from "lucide-react";

function getInitials(name = "User") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Top bar user menu with avatar initials and accessible sign-out dropdown.
 */
export function UserMenu({
  user = { name: "Demo User", email: "demo@kabanitech.com" },
  onSignOut,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1 text-left transition-colors hover:border-border hover:bg-surface-subtle"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white"
          aria-hidden="true"
        >
          {getInitials(user?.name)}
        </span>
        <span className="hidden sm:flex flex-col min-w-0">
          <span className="max-w-[140px] truncate text-sm font-medium leading-tight text-ink">
            {user?.name || "Account"}
          </span>
          <span className="max-w-[140px] truncate text-[11px] text-muted">
            {user?.email || "Admin"}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-lg border border-border bg-surface py-1.5 shadow-popover z-40"
        >
          <div className="border-b border-border px-4 py-2.5">
            <div className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-muted shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {user?.name || "Demo User"}
                </p>
                <p className="truncate text-xs text-muted">
                  {user?.email || "demo@kabanitech.com"}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSignOut?.();
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-medium text-danger-text transition-colors hover:bg-danger-bg"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}
