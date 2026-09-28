"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface User {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  role?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isHydrated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
  setHydrated: (hydrated: boolean) => void;
}

type AuthPatch = Partial<Pick<AuthState, "user" | "token" | "isHydrated">>;

let patchAuth: (partial: AuthPatch) => void = () => {};

function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1] ?? "") : undefined;
}

function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const encoded = token.split(".")[1];
    if (!encoded) return null;
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as { exp?: number };
  } catch {
    return null;
  }
}

function isTokenValid(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  return !payload.exp || payload.exp * 1000 > Date.now();
}

function setAuthCookie(token: string) {
  if (typeof document === "undefined") return;
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `learner-auth-token=${token}; expires=${expires.toUTCString()}; path=/; SameSite=Lax${secure}`;
}

function clearAuthCookie() {
  if (typeof document === "undefined") return;
  const expired = "expires=Thu, 01 Jan 1970 00:00:00 UTC";
  document.cookie = `learner-auth-token=; ${expired}; path=/;`;
  document.cookie = `learner-auth-token=; ${expired}; path=/; SameSite=Lax;`;
  document.cookie = `learner-auth-token=; ${expired}; path=/; SameSite=Lax; Secure;`;
}

function finishHydration(state: AuthState | undefined) {
  if (!state) {
    patchAuth({ isHydrated: true });
    return;
  }

  const cookie = getCookie("learner-auth-token");
  const cookieValid = !!cookie && isTokenValid(cookie);
  const persistedValid = !!state.token && isTokenValid(state.token);

  if (state.user && persistedValid && state.token) {
    if (!cookieValid) setAuthCookie(state.token);
    patchAuth({ isHydrated: true });
    return;
  }

  if (state.user && !cookieValid) {
    patchAuth({ user: null, token: null, isHydrated: true });
    clearAuthCookie();
    return;
  }

  if (!state.user && cookie) clearAuthCookie();
  patchAuth({ isHydrated: true });
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => {
      patchAuth = (partial) => set(partial);
      return {
        user: null,
        token: null,
        isHydrated: false,
        login: (user: User, token: string) => {
          set({ user, token, isHydrated: true });
          if (typeof window !== "undefined") {
            localStorage.setItem("learner-auth-token", token);
            setAuthCookie(token);
          }
        },
        logout: () => {
          set({ user: null, token: null });
          if (typeof window !== "undefined") {
            localStorage.removeItem("learner-auth-token");
            localStorage.removeItem("learner-auth");
            localStorage.removeItem("learner-offline-cache");
            sessionStorage.clear();
            const hostname = window.location.hostname;
            const cookies = document.cookie.split(";");
            for (const cookie of cookies) {
              const eqPos = cookie.indexOf("=");
              const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
              if (name) {
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;domain=${hostname};`;
                if (hostname !== "localhost") {
                  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;domain=.${hostname};`;
                }
                document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;SameSite=Lax;`;
              }
            }
          }
        },
        setUser: (user: User) => set({ user }),
        setHydrated: (hydrated: boolean) => set({ isHydrated: hydrated }),
      };
    },
    {
      name: "learner-auth",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
      onRehydrateStorage: () => (state) => {
        finishHydration(state);
      },
    }
  )
);
