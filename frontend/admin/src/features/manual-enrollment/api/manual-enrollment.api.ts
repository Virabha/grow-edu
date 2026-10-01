import { apiClient } from "@/lib/api/client";

import type {
  AddEnrollmentsResponse,
  CreateInvitationsResponse,
  GetLinkResult,
  InvitationStatus,
  InvitationsResponse,
  ResendInvitationResult,
  RevokeInvitationResult,
} from "../types";

export const manualEnrollmentApi = {
  enrolExisting: (batchId: string, userIds: string[]) =>
    apiClient
      .post<AddEnrollmentsResponse>(`/batches/${batchId}/enrollments`, {
        userIds,
      })
      .then((r) => r.data),

  inviteByEmail: (batchId: string, emails: string[]) =>
    apiClient
      .post<CreateInvitationsResponse>(`/batches/${batchId}/invitations`, {
        emails,
        role: "LEARNER",
      })
      .then((r) => r.data),

  listInvitations: (
    batchId: string,
    params?: { status?: InvitationStatus; page?: number; limit?: number },
  ) =>
    apiClient
      .get<InvitationsResponse>(`/batches/${batchId}/invitations`, { params })
      .then((r) => r.data),

  resendInvitation: (invitationId: string) =>
    apiClient
      .post<ResendInvitationResult>(`/invitations/${invitationId}/resend`)
      .then((r) => r.data),

  revokeInvitation: (invitationId: string) =>
    apiClient
      .post<RevokeInvitationResult>(`/invitations/${invitationId}/revoke`)
      .then((r) => r.data),

  getInvitationLink: (invitationId: string) =>
    apiClient
      .post<GetLinkResult>(`/invitations/${invitationId}/get-link`)
      .then((r) => r.data),
};
