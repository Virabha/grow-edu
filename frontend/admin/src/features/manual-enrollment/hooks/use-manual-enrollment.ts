"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

import { manualEnrollmentApi } from "../api/manual-enrollment.api";
import type { InvitationStatus } from "../types";

export const invitationKeys = {
  all: () => ["invitations"] as const,
  forBatch: (batchId?: string, status?: InvitationStatus) =>
    [...invitationKeys.all(), "batch", batchId, status] as const,
};

export function useBatchInvitations(
  batchId: string | null,
  status?: InvitationStatus,
) {
  return useQuery({
    queryKey: invitationKeys.forBatch(batchId ?? undefined, status),
    queryFn: () => {
      if (!batchId) throw new Error("A batch is required");
      return manualEnrollmentApi.listInvitations(batchId, {
        status,
        limit: 50,
      });
    },
    enabled: Boolean(batchId),
  });
}

export function useEnrolExistingUsers(batchId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userIds: string[]) => {
      if (!batchId) throw new Error("A batch is required");
      return manualEnrollmentApi.enrolExisting(batchId, userIds);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
    },
  });
}

export function useInviteByEmail(batchId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (emails: string[]) => {
      if (!batchId) throw new Error("A batch is required");
      return manualEnrollmentApi.inviteByEmail(batchId, emails);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invitationKeys.all() });
      qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
    },
  });
}

export function useResendInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      manualEnrollmentApi.resendInvitation(invitationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invitationKeys.all() });
    },
  });
}

export function useRevokeInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      manualEnrollmentApi.revokeInvitation(invitationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invitationKeys.all() });
    },
  });
}

export function useGetInvitationLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      manualEnrollmentApi.getInvitationLink(invitationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invitationKeys.all() });
    },
  });
}
