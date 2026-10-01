import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/lib/store/auth-store";
import { useRouter } from "next/navigation";

interface LoginDto {
  email: string;
  password: string;
}

interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: string;
}

interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role?: string;
  };
}

export interface SignedInDevice {
  deviceId: string;
  browser: string;
  os: string;
  deviceType: "desktop" | "mobile" | "tablet";
  ipAddress: string;
  lastActiveAt: string;
}

export interface DeviceLimitRefusal {
  code: "DEVICE_LIMIT_REACHED";
  message: string;
  limit: number;
  devices: SignedInDevice[];
  evictionToken: string;
}

export function deviceLimitFrom(err: unknown): DeviceLimitRefusal | null {
  const body = (err as { response?: { data?: unknown } })?.response?.data;
  if (typeof body !== "object" || body === null) return null;
  const refusal = body as Partial<DeviceLimitRefusal>;
  if (refusal.code !== "DEVICE_LIMIT_REACHED") return null;
  if (!refusal.evictionToken || !Array.isArray(refusal.devices)) return null;
  return refusal as DeviceLimitRefusal;
}

function resolvePostLoginPath(): string {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("redirect");
  const isSameOrigin =
    requested !== null &&
    requested.startsWith("/") &&
    !requested.startsWith("//");
  return isSameOrigin ? requested : "/";
}

export function useLogin() {
  const { login } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationKey: ["login"],
    mutationFn: async (dto: LoginDto): Promise<AuthResponse> => {
      const { data } = await apiClient.post<unknown>("/auth/login", dto);
      if (
        typeof data === "object" &&
        data !== null &&
        "secondFactorRequired" in data
      ) {
        throw new Error(
          "Your account requires staff authentication. Please sign in through the admin panel.",
        );
      }
      return data as AuthResponse;
    },
    onSuccess: (data) => {
      login(data.user, data.access_token);
      router.push(resolvePostLoginPath());
    },
  });
}

export function useSignOutOtherDeviceAndContinue() {
  const { login } = useAuthStore();
  const router = useRouter();

  return useMutation({
    mutationKey: ["login", "evict-devices"],
    mutationFn: async (dto: {
      evictionToken: string;
      deviceIds: string[];
    }): Promise<AuthResponse> => {
      const { data } = await apiClient.post<AuthResponse>(
        "/auth/devices/evict",
        dto,
      );
      return data;
    },
    onSuccess: (data) => {
      login(data.user, data.access_token);
      router.push(resolvePostLoginPath());
    },
  });
}

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationKey: ["register"],
    mutationFn: async (dto: RegisterDto): Promise<AuthResponse> => {
      const { data } = await apiClient.post<AuthResponse>(
        "/auth/register",
        dto,
      );
      return data;
    },
    onSuccess: () => {
      router.push("/login");
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationKey: ["forgot-password"],
    mutationFn: async (email: string) => {
      const { data } = await apiClient.post<{ message?: string }>(
        "/auth/forgot-password",
        { email },
      );
      return data;
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationKey: ["reset-password"],
    mutationFn: async (payload: { token: string; newPassword: string }) => {
      const { data } = await apiClient.post<{ message?: string }>(
        "/auth/reset-password",
        payload,
      );
      return data;
    },
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationKey: ["verify-email"],
    mutationFn: async (token: string) => {
      const { data } = await apiClient.post<{ message?: string }>(
        "/auth/verify-email",
        { token },
      );
      return data;
    },
  });
}
