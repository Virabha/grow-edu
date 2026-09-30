"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { axiosGet, axiosPost, axiosDelete } from "@/lib/api/client";

export type ContractStatus =
  | "DRAFT"
  | "AWAITING_PAYMENT"
  | "ACTIVE"
  | "EXPIRING"
  | "EXPIRED"
  | "CANCELLED";

export interface ContractBatch {
  batchId: string;
  title: string;
  slug: string;
}

export interface MyContract {
  contractId: string;
  title: string;
  status: ContractStatus;
  seatCount: number;
  seatsClaimed: number;
  seatsRemaining: number;
  daysUntilExpiry: number;
  startsAt: string;
  endsAt: string;
  batches: ContractBatch[];
}

export interface RosterEntry {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  claimedAt: string;
}

export interface BulkUploadResult {
  uploadId: string;
  status: "PROCESSING" | "DONE";
  rowCount: number;
  rowResults?: Array<{
    row: number;
    email: string | null;
    status: "ADDED" | "EXISTING" | "INVALID" | "SEAT_POOL_EXHAUSTED" | "CONTRACT_NOT_ACTIVE";
    reason?: string;
  }>;
}

export function useMyContracts(enabled = true) {
  return useQuery({
    queryKey: ["corporate", "me", "contracts"],
    queryFn: async () => {
      const res = await axiosGet<MyContract[]>("corporate/me/contracts");
      return res.data;
    },
    enabled,
  });
}

export function useContractRoster(contractId: string | null, search = "") {
  const term = search.trim();
  return useQuery({
    queryKey: ["corporate", "me", "roster", contractId, term],
    queryFn: async () => {
      const res = await axiosGet<RosterEntry[]>(
        `corporate/me/contracts/${contractId}/roster`,
        term === "" ? undefined : { search: term },
      );
      return res.data;
    },
    enabled: !!contractId,
  });
}

export function useUploadResult(
  contractId: string | null,
  uploadId: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["corporate", "me", "upload", contractId, uploadId],
    queryFn: async () => {
      const res = await axiosGet<BulkUploadResult>(
        `corporate/me/contracts/${contractId}/roster/uploads/${uploadId}`,
      );
      return res.data;
    },
    enabled: !!contractId && !!uploadId && enabled,
    refetchInterval: (data) =>
      data?.status === "PROCESSING" ? 2000 : false,
  });
}

export function useAddRosterMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      email,
      firstName,
      lastName,
    }: {
      contractId: string;
      email: string;
      firstName?: string;
      lastName?: string;
    }) => {
      const res = await axiosPost(
        `corporate/me/contracts/${contractId}/roster`,
        { email, firstName, lastName },
      );
      return res.data;
    },
    onSuccess: (_data, { contractId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "roster", contractId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "contracts"],
      });
    },
  });
}

export function useRemoveRosterMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      userId,
      reason,
    }: {
      contractId: string;
      userId: string;
      reason?: string;
    }) => {
      const res = await axiosDelete<unknown>(
        `corporate/me/contracts/${contractId}/roster/${userId}`,
        reason ? { reason } : undefined,
      );
      return res.data;
    },
    onSuccess: (_data, { contractId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "roster", contractId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "contracts"],
      });
    },
  });
}

export interface JoinLink {
  joinLinkId: string;
  generation: number;
  expiresAt: string;
  contractId: string;
  token: string;
}

export function useIssueJoinLink() {
  return useMutation({
    mutationFn: async ({
      contractId,
      expiresAt,
    }: {
      contractId: string;
      expiresAt?: string;
    }) => {
      const res = await axiosPost<JoinLink>(
        `corporate/me/contracts/${contractId}/join-link`,
        expiresAt ? { expiresAt } : {},
      );
      return res.data;
    },
  });
}

export function useRevokeJoinLinks() {
  return useMutation({
    mutationFn: async ({ contractId }: { contractId: string }) => {
      const res = await axiosDelete<{ revoked: number }>(
        `corporate/me/contracts/${contractId}/join-link`,
      );
      return res.data;
    },
  });
}

export function useBulkRosterUpload() {
  return useMutation({
    mutationFn: async ({
      contractId,
      rows,
    }: {
      contractId: string;
      rows: Array<{ email?: string; firstName?: string; lastName?: string }>;
    }) => {
      const res = await axiosPost<BulkUploadResult>(
        `corporate/me/contracts/${contractId}/roster/bulk`,
        { rows },
      );
      return res.data;
    },
  });
}

export interface SubGroup {
  subGroupId: string;
  contractId: string;
  name: string;
  createdBy: string;
  createdAt: string;
  memberCount: number;
}

export interface SubGroupMember {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  addedAt: string;
}

export function useSubGroups(contractId: string | null) {
  return useQuery({
    queryKey: ["corporate", "me", "sub-groups", contractId],
    queryFn: async () => {
      const res = await axiosGet<SubGroup[]>(
        `corporate/me/contracts/${contractId}/sub-groups`,
      );
      return res.data;
    },
    enabled: !!contractId,
  });
}

export function useCreateSubGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      name,
    }: {
      contractId: string;
      name: string;
    }) => {
      const res = await axiosPost<SubGroup>(
        `corporate/me/contracts/${contractId}/sub-groups`,
        { name },
      );
      return res.data;
    },
    onSuccess: (_data, { contractId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-groups", contractId],
      });
    },
  });
}

export function useDeleteSubGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      subGroupId,
    }: {
      contractId: string;
      subGroupId: string;
    }) => {
      const res = await axiosDelete<{ deleted: boolean }>(
        `corporate/me/contracts/${contractId}/sub-groups/${subGroupId}`,
      );
      return res.data;
    },
    onSuccess: (_data, { contractId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-groups", contractId],
      });
    },
  });
}

export function useSubGroupMembers(
  contractId: string,
  subGroupId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["corporate", "me", "sub-group-members", contractId, subGroupId],
    queryFn: async () => {
      const res = await axiosGet<SubGroupMember[]>(
        `corporate/me/contracts/${contractId}/sub-groups/${subGroupId}/members`,
      );
      return res.data;
    },
    enabled: !!contractId && !!subGroupId && enabled,
  });
}

export function useAddSubGroupMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      subGroupId,
      userId,
    }: {
      contractId: string;
      subGroupId: string;
      userId: string;
    }) => {
      const res = await axiosPost(
        `corporate/me/contracts/${contractId}/sub-groups/${subGroupId}/members`,
        { userId },
      );
      return res.data;
    },
    onSuccess: (_data, { contractId, subGroupId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-groups", contractId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-group-members", contractId, subGroupId],
      });
    },
  });
}

export function useRemoveSubGroupMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      contractId,
      subGroupId,
      userId,
    }: {
      contractId: string;
      subGroupId: string;
      userId: string;
    }) => {
      const res = await axiosDelete<{ removed: boolean }>(
        `corporate/me/contracts/${contractId}/sub-groups/${subGroupId}/members/${userId}`,
      );
      return res.data;
    },
    onSuccess: (_data, { contractId, subGroupId }) => {
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-groups", contractId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["corporate", "me", "sub-group-members", contractId, subGroupId],
      });
    },
  });
}
