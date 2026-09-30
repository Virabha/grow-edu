"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "@/lib/hooks/use-notifications";
import { useBrowserNotifications } from "@/lib/hooks/use-browser-notifications";
import { useAuthStore } from "@/lib/store/auth-store";

function inAppHref(link: string | null): string | null {
  if (link === null) return null;
  const value = link.trim();
  if (value === "") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

export function NotificationBell() {
  const { token } = useAuthStore();
  const isLoggedIn = !!token;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const { data: unread } = useUnreadCount(isLoggedIn);
  const { data: list, isLoading } = useNotifications({ limit: 15 }, isLoggedIn && open);
  const markAllRead = useMarkAllRead();
  const markRead = useMarkRead();
  useBrowserNotifications(isLoggedIn);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  if (!isLoggedIn) return null;

  const items = list?.data ?? [];
  const unreadCount = unread?.count ?? 0;
  const unreadLabel =
    unreadCount === 1 ? "1 unread notification" : `${unreadCount} unread notifications`;

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="sm"
        className="relative h-9 w-9 p-0"
        onClick={() => setOpen((v) => !v)}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadLabel}` : "Notifications"
        }
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            aria-hidden
            className="absolute right-1 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-semibold text-destructive-foreground"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[360px] overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <p className="font-display text-sm font-medium">Notifications</p>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
              >
                <Check className="size-3" />
                Mark all read
              </Button>
            )}
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Loading…
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                You&apos;re all caught up.
              </div>
            ) : (
              <ul>
                {items.map((n) => {
                  const inner = (
                    <div
                      className={`flex items-start gap-3 border-b border-border/40 px-3 py-3 transition-colors hover:bg-muted/40 ${
                        n.read ? "opacity-70" : ""
                      }`}
                    >
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          n.read ? "bg-muted-foreground/30" : "bg-primary"
                        }`}
                      >
                        <span className="sr-only">
                          {n.read ? "Read" : "Unread"}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium line-clamp-2">{n.title}</p>
                        {n.body && (
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                            {n.body}
                          </p>
                        )}
                        <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                  const href = inAppHref(n.link);
                  const activate = () => {
                    if (!n.read) markRead.mutate([n.notificationId]);
                    setOpen(false);
                  };
                  return (
                    <li key={n.notificationId}>
                      {href ? (
                        <Link href={href} onClick={activate}>
                          {inner}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={activate}
                          className="w-full text-left"
                        >
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
