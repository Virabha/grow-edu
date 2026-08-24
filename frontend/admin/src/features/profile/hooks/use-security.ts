"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axiosGet, axiosPost } from "@/lib/api/client";

export interface SecondFactorStatus {
  enrolled: boolean;
  required: boolean;
  recoveryCodesRemaining: number;
  rotationPending: boolean;
}

export interface SecondFactorSetup {
  secret: string;
  recoveryCodes: string[];
  otpauthUri: string;
}

export interface BeginRotationDto {
  password: string;
  code: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

const SECOND_FACTOR_KEY = ["auth", "second-factor"] as const;

export function useSecondFactorStatus() {
  return useQuery({
    queryKey: SECOND_FACTOR_KEY,
    queryFn: async () => {
      const res = await axiosGet<SecondFactorStatus>("auth/second-factor");
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useBeginSetup() {
  return useMutation({
    mutationFn: async () => {
      const res = await axiosPost<SecondFactorSetup>(
        "auth/second-factor/setup",
        {},
      );
      return res.data;
    },
  });
}

export function useConfirmSetup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await axiosPost<{
        enrolled: boolean;
        recoveryCodes: string[];
      }>("auth/second-factor/confirm", { code });
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECOND_FACTOR_KEY });
    },
  });
}

export function useBeginRotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dto: BeginRotationDto) => {
      const res = await axiosPost<SecondFactorSetup>(
        "auth/second-factor/rotate",
        dto,
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECOND_FACTOR_KEY });
    },
  });
}

export function useConfirmRotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await axiosPost<{
        enrolled: boolean;
        recoveryCodes: string[];
      }>("auth/second-factor/rotate/confirm", { code });
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECOND_FACTOR_KEY });
    },
  });
}

export function useCancelRotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await axiosPost<{ rotationPending: boolean }>(
        "auth/second-factor/rotate/cancel",
        {},
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SECOND_FACTOR_KEY });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (dto: ChangePasswordDto) => {
      const res = await axiosPost<{ message: string }>(
        "users/me/password",
        dto,
      );
      return res.data;
    },
  });
}
