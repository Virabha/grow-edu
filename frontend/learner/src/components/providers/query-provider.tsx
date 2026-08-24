"use client";

import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { useState, type ReactNode } from "react";

export const OFFLINE_CACHE_KEY = "learner-offline-cache";

const CACHE_BUSTER = process.env.NEXT_PUBLIC_CACHE_BUSTER ?? "dev";

const OFFLINE_QUERY_PREFIXES = [
  ["study-plan", "continue-learning"],
  ["study-plan", "mine"],
  ["course-player", "content"],
  ["course-player", "rich-content"],
  ["course-player", "progress"],
];

function isOfflineSafe(queryKey: readonly unknown[]): boolean {
  return OFFLINE_QUERY_PREFIXES.some((prefix) =>
    prefix.every((segment, index) => queryKey[index] === segment),
  );
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60 * 1000 },
        },
      }),
  );

  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window === "undefined" ? undefined : window.localStorage,
      key: OFFLINE_CACHE_KEY,
      throttleTime: 2000,
    }),
  );

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        buster: CACHE_BUSTER,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            query.state.status === "success" && isOfflineSafe(query.queryKey),
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
