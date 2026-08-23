import type { QueryClient } from "@tanstack/react-query";

import { authApi } from "@/lib/api/services/auth";
import { useAuthStore } from "@/lib/store/auth-store";

export async function signOut(queryClient: QueryClient): Promise<void> {
  await authApi.logout().catch(() => undefined);
  useAuthStore.getState().logout();
  queryClient.clear();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}
