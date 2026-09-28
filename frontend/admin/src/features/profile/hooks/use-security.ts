"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axiosDelete, axiosGet, axiosPost } from "@/lib/api/client";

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

export function useDisableSecondFactor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await axiosPost<{ enrolled: boolean }>(
        "auth/second-factor/disable",
        { code },
      );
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

export type DeviceType = "desktop" | "mobile" | "tablet";

export interface Device {
  deviceId: string;
  browser: string;
  os: string;
  deviceType: DeviceType;
  ipAddress: string;
  lastActiveAt: string;
  location: string;
  current: boolean;
}

const DEVICES_KEY = ["users", "me", "devices"] as const;

export function useDevices() {
  return useQuery({
    queryKey: DEVICES_KEY,
    queryFn: async () => {
      const res = await axiosGet<Device[]>("users/me/devices");
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useSignOutDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await axiosDelete<{ message: string }>(
        `users/me/devices/${deviceId}`,
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEVICES_KEY });
    },
  });
}

export function useSignOutOtherDevices() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await axiosPost<{ message: string; removed: number }>(
        "users/me/devices/logout-others",
        {},
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEVICES_KEY });
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dto: ChangePasswordDto) => {
      const res = await axiosPost<{
        message: string;
        otherSessionsEnded: number;
      }>("users/me/password", dto);
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEVICES_KEY });
    },
  });
}
