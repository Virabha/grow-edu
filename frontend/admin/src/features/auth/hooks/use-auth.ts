"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store/auth-store";
import { authApi } from "../api/auth.api";
import {
    LoginDto,
    RegisterDto,
    ForgotPasswordDto,
    ResetPasswordDto,
    AuthSuccess,
    SecondFactorCompleteDto,
    User,
} from "../types";
import { env } from "@/lib/env";
import {
    dashboardForRole,
    persistAuthCookie,
    resolvePostLoginPath,
} from "@/lib/auth/access";

function getPostLoginDestination(role: string): string {
    if (role === "LEARNER") {
        const base = env.NEXT_PUBLIC_LEARNER_URL.replace(/\/$/, "");
        return `${base}/my-courses`;
    }
    return dashboardForRole(role);
}

function applyAuthSuccess(
    data: AuthSuccess,
    setUser: (user: User | null) => void,
    setToken: (token: string | null) => void,
    invalidateQueries: () => void,
    push: (href: string) => void,
) {
    persistAuthCookie(data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    invalidateQueries();
    const defaultDest = getPostLoginDestination(data.user.role);
    const dest =
        data.user.role !== "LEARNER" && typeof window !== "undefined"
            ? resolvePostLoginPath(
                data.user.role,
                new URLSearchParams(window.location.search).get("redirect"),
            )
            : defaultDest;
    if (dest.startsWith("http://") || dest.startsWith("https://")) {
        window.location.assign(dest);
    } else {
        push(dest);
    }
}

export function useLogin() {
    const { setUser, setToken } = useAuthStore();
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: (dto: LoginDto) => authApi.login(dto),
        onSuccess: (data) => {
            if (!("secondFactorRequired" in data)) {
                applyAuthSuccess(data, setUser, setToken, () => queryClient.invalidateQueries(), router.push);
            }
        },
    });
}

export function useCompleteSecondFactor() {
    const { setUser, setToken } = useAuthStore();
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: (dto: SecondFactorCompleteDto) => authApi.completeLogin(dto),
        onSuccess: (data) => {
            applyAuthSuccess(data, setUser, setToken, () => queryClient.invalidateQueries(), router.push);
        },
    });
}

export function useConfirmSecondFactor() {
    const { setUser, setToken } = useAuthStore();
    const queryClient = useQueryClient();
    const router = useRouter();
    return useMutation({
        mutationFn: (dto: SecondFactorCompleteDto) => authApi.confirmSetup(dto),
        onSuccess: (data) => {
            applyAuthSuccess(data, setUser, setToken, () => queryClient.invalidateQueries(), router.push);
        },
    });
}

export function useRegister() {
    const router = useRouter();
    return useMutation({
        mutationFn: (dto: RegisterDto) => authApi.register(dto),
        onSuccess: (data) => {
            router.push(`/verify-email-pending?email=${encodeURIComponent(data.email)}`);
        },
    });
}

export function useForgotPassword() {
    return useMutation({
        mutationFn: (dto: ForgotPasswordDto) => authApi.forgotPassword(dto),
    });
}

export function useResetPassword() {
    const router = useRouter();
    return useMutation({
        mutationFn: (dto: ResetPasswordDto) => authApi.resetPassword(dto),
        onSuccess: () => {
            router.push("/login");
        },
    });
}

export function useVerifyEmail() {
    return useMutation({
        mutationFn: (token: string) => authApi.verifyEmail(token),
    });
}
