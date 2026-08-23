"use client";
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { axiosGet, axiosPatch } from "@/lib/api/client";
import { useAuthStore } from "@/lib/store/auth-store";

export interface MeProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  profileImage: string | null;
  emailVerified: boolean;
  companyId: string | null;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  social: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateMeDto {
  firstName?: string;
  lastName?: string;
  profileImage?: string | null;
  headline?: string;
  bio?: string;
  phone?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  social?: Record<string, string>;
}

const ME_KEY = ["users", "me"] as const;

function syncAuthUserFromProfile(profile: MeProfile) {
  const { user, setUser } = useAuthStore.getState();
  if (!user) return;
  if (
    user.firstName === profile.firstName &&
    user.lastName === profile.lastName &&
    user.email === profile.email &&
    user.emailVerified === profile.emailVerified &&
    (user.companyId ?? null) === (profile.companyId ?? null)
  ) {
    return;
  }
  setUser({
    ...user,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    emailVerified: profile.emailVerified,
    companyId: profile.companyId,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      const res = await axiosGet<MeProfile>("users/me");
      return res.data;
    },
    staleTime: 60_000,
  });
}

/** Keep the persisted auth store aligned with /users/me (e.g. after profile edits or seed name fixes). */
export function useSyncAuthFromProfile() {
  const { data } = useProfile();
  useEffect(() => {
    if (data) syncAuthUserFromProfile(data);
  }, [data]);
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateMeDto) => {
      const res = await axiosPatch<MeProfile>("users/me", data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(ME_KEY, data);
      syncAuthUserFromProfile(data);
    },
  });
}
