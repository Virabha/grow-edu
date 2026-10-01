"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/store/auth-store";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "../hooks/use-notifications";
import { useBrowserNotifications } from "../hooks/use-browser-notifications";
import {
  notificationCentrePath,
  resolveNotificationLink,
} from "../lib/notification-link";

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

const triggerClassName =
  "relative flex size-8 shrink-0 items-center justify-center overflow-visible rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function SidebarNotificationsItem({
  collapsed,
}: {
  collapsed: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const { data: unread } = useUnreadCount(mounted);
  const { data: list, isLoading } = useNotifications(
    { limit: 15 },
    mounted && open
  );
  const markAllRead = useMarkAllRead();
  const markRead = useMarkRead();
  const role = useAuthStore((s) => s.user?.role);
  useBrowserNotifications(mounted);

  useEffect(() => {
    setMounted(true);
  }, []);

  const items = list?.data ?? [];
  const unreadCount = unread?.count ?? 0;
  const unreadLabel =
    unreadCount === 1 ? "1 unread notification" : `${unreadCount} unread notifications`;

  const badge =
    mounted && unreadCount > 0 ? (
      <span
        aria-hidden
        className="pointer-events-none absolute right-0.5 top-0.5 z-10 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-destructive px-0.5 text-[8px] font-semibold leading-none text-destructive-foreground"
      >
        {unreadCount > 9 ? "9+" : unreadCount}
      </span>
    ) : null;

  const centrePath = notificationCentrePath(role);

  if (centrePath !== null) {
    return (
      <motion.div
        layout
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="shrink-0"
      >
        <Link
          href={centrePath}
          suppressHydrationWarning
          title="Notifications"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadLabel}` : "Notifications"}
          className={cn(triggerClassName)}
        >
          <Bell className="size-4" />
          {badge}
        </Link>
      </motion.div>
    );
  }

  const trigger = (
    <button
      type="button"
      suppressHydrationWarning
      title="Notifications"
      aria-label={
        unreadCount > 0 ? `Notifications, ${unreadLabel}` : "Notifications"
      }
      className={cn(triggerClassName)}
    >
      <Bell className="size-4" />
      {badge}
    </button>
  );

  return (
    <motion.div
      layout
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="shrink-0"
    >
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent
          side={collapsed ? "right" : "top"}
          align={collapsed ? "end" : "start"}
          sideOffset={8}
          className="w-[360px] p-0"
        >
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <p className="font-display text-sm font-medium">Notifications</p>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isLoading}
              >
                <Check className="size-3" />
                Mark all read
              </Button>
            )}
          </div>
          <ScrollArea className="max-h-[400px]">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Loading…
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                You're all caught up.
              </div>
            ) : (
              <ul>
                {items.map((n) => {
                  const inner = (
                    <div
                      className={cn(
                        "flex items-start gap-3 border-b border-border/40 px-3 py-3 transition-colors hover:bg-muted/40",
                        n.read && "opacity-70"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          n.read ? "bg-muted-foreground/30" : "bg-primary"
                        )}
                      >
                        <span className="sr-only">
                          {n.read ? "Read" : "Unread"}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium line-clamp-2">
                          {n.title}
                        </p>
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
                  const href = resolveNotificationLink(n, role);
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
          </ScrollArea>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );
}
