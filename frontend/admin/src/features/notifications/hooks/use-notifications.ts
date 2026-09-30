"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api/notifications.api";
import type { NotificationsResponse } from "../types";

const KEYS = {
  list: (params?: { page?: number; limit?: number }) =>
    ["notifications", "list", params] as const,
  unread: () => ["notifications", "unread"] as const,
};

export function useNotifications(
  params?: { page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: KEYS.list(params),
    queryFn: () => notificationsApi.list(params),
    enabled,
  });
}

export function useUnreadCount(enabled = true) {
  return useQuery({
    queryKey: KEYS.unread(),
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    enabled,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => notificationsApi.markRead(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: ["notifications"] });

      const prevLists = qc.getQueriesData<NotificationsResponse>({
        queryKey: ["notifications", "list"],
      });
      const prevUnread = qc.getQueryData<{ count: number }>(KEYS.unread());

      qc.setQueriesData<NotificationsResponse>(
        { queryKey: ["notifications", "list"] },
        (old) => {
          if (!old) return old;
          let decremented = 0;
          const data = old.data.map((n) => {
            if (ids.includes(n.notificationId) && !n.read) {
              decremented++;
              return { ...n, read: true };
            }
            return n;
          });
          return { ...old, data, unread: Math.max(0, old.unread - decremented) };
        },
      );

      if (prevUnread) {
        const readingUnread = prevLists
          .flatMap(([, d]) => d?.data ?? [])
          .filter((n) => ids.includes(n.notificationId) && !n.read).length;
        qc.setQueryData(KEYS.unread(), {
          count: Math.max(0, prevUnread.count - readingUnread),
        });
      }

      return { prevLists, prevUnread };
    },
    onError: (_err, _ids, context) => {
      if (!context) return;
      for (const [key, data] of context.prevLists) {
        qc.setQueryData(key, data);
      }
      if (context.prevUnread) {
        qc.setQueryData(KEYS.unread(), context.prevUnread);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ["notifications"] });

      const prevLists = qc.getQueriesData<NotificationsResponse>({
        queryKey: ["notifications", "list"],
      });
      const prevUnread = qc.getQueryData<{ count: number }>(KEYS.unread());

      qc.setQueriesData<NotificationsResponse>(
        { queryKey: ["notifications", "list"] },
        (old) =>
          old
            ? {
                ...old,
                data: old.data.map((n) => ({ ...n, read: true })),
                unread: 0,
              }
            : old,
      );
      qc.setQueryData(KEYS.unread(), { count: 0 });

      return { prevLists, prevUnread };
    },
    onError: (_err, _vars, context) => {
      if (!context) return;
      for (const [key, data] of context.prevLists) {
        qc.setQueryData(key, data);
      }
      if (context.prevUnread) {
        qc.setQueryData(KEYS.unread(), context.prevUnread);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
