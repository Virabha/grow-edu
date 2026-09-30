import axios, { AxiosError } from "axios";
import { env } from "@/lib/env";
import { isProtectedPath } from "@/lib/auth/protected-paths";

function getBaseUrl(): string {
  const configured = env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  if (typeof window !== "undefined") {
    try {
      if (new URL(configured).port === "6000") return "/api";
    } catch {
    }
  }
  return configured;
}

export const apiClient = axios.create({
  baseURL: getBaseUrl(),
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("learner-auth");
      if (raw) {
        const parsed = JSON.parse(raw);
        const token = parsed?.state?.token as string | undefined;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch {
      // noop
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string | string[]; error?: string; code?: string }>) => {
    if (
      error.response?.status === 503 &&
      error.response.data?.code === "MAINTENANCE_MODE" &&
      typeof window !== "undefined"
    ) {
      window.location.href = "/maintenance";
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && typeof window !== "undefined") {
      try {
        localStorage.removeItem("learner-auth");
      } catch {
        // noop
      }
      document.cookie =
        "learner-auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

      const { pathname, search } = window.location;
      if (isProtectedPath(pathname)) {
        const target = `${pathname}${search}`;
        window.location.href = `/login?redirect=${encodeURIComponent(target)}`;
      }
    }

    if (error.message === "Network Error" || error.code === "ERR_NETWORK") {
      const base = apiClient.defaults.baseURL ?? "";
      const url = error.config?.url ? `${base}${error.config.url}` : base;
      Object.assign(error, {
        message: `Network Error calling ${url}. Check that the API is running and CORS is configured.`,
      });
    } else if (error.response?.data) {
      // Surface NestJS-style { message } so toasts/UI show what really went wrong.
      const raw = error.response.data.message ?? error.response.data.error;
      if (raw) {
        const msg = Array.isArray(raw) ? raw.join(", ") : String(raw);
        Object.assign(error, { message: msg });
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
