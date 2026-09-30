"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BellOff, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/lib/store/auth-store";
import { cn } from "@/lib/utils";
import {
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from "../hooks/use-notifications";
import { resolveNotificationLink } from "../lib/notification-link";
import type { Notification } from "../types";

const PAGE_SIZE = 20;

function formatWhen(iso: string): string {
  const then = new Date(iso);
  const diff = Date.now() - then.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return then.toLocaleString();
}

export function NotificationCentre() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useNotifications({ page, limit: PAGE_SIZE });
  const { data: unread } = useUnreadCount();
  const markAllRead = useMarkAllRead();
  const markRead = useMarkRead();
  const role = useAuthStore((s) => s.user?.role);

  const clearedRef = useRef(false);
  const newAtOpenRef = useRef<Set<string>>(new Set());
  const clearAll = markAllRead.mutate;

  useEffect(() => {
    if (clearedRef.current) return;
    if (!data) return;
    clearedRef.current = true;
    for (const n of data.data) {
      if (!n.read) newAtOpenRef.current.add(n.notificationId);
    }
    if (data.unread > 0) clearAll();
  }, [data, clearAll]);

  const items: Notification[] = data?.data ?? [];
  const totalPages = data?.pagination.totalPages ?? 1;
  const unreadCount = unread?.count ?? 0;

  return (
    <PageLayout
      header="Notifications"
      description="Course reviews, doubts and platform updates sent to your account."
      actions={
        unreadCount > 0 ? (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => clearAll()}
            disabled={markAllRead.isLoading}
          >
            <Check className="size-4" />
            Mark all read
          </Button>
        ) : null
      }
      pagination={
        totalPages > 1 ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-md" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BellOff />}
          title="Nothing to catch up on"
          description="Reviews, doubts and course updates for your account will land here."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {items.map((n) => {
            const href = resolveNotificationLink(n, role);
            const isNew = newAtOpenRef.current.has(n.notificationId);
            const row = (
              <div className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    isNew ? "bg-primary" : "bg-muted-foreground/30",
                  )}
                >
                  <span className="sr-only">{isNew ? "New" : "Seen"}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.body ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>
                  ) : null}
                  <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {formatWhen(n.createdAt)}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={n.notificationId}>
                {href ? (
                  <Link
                    href={href}
                    className="block"
                    onClick={() => {
                      if (!n.read) markRead.mutate([n.notificationId]);
                    }}
                  >
                    {row}
                  </Link>
                ) : (
                  row
                )}
              </li>
            );
          })}
        </ul>
      )}
    </PageLayout>
  );
}
