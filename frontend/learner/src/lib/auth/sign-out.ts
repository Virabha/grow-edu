import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/lib/store/auth-store";

export async function signOut(redirectTo = "/"): Promise<void> {
  await apiClient.post("/auth/logout").catch(() => undefined);
  useAuthStore.getState().logout();
  if (typeof window !== "undefined") {
    window.location.href = redirectTo;
  }
}
