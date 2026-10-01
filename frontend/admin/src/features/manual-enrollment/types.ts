export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export type InviteOutcome =
  | "invited"
  | "already_enrolled"
  | "already_invited"
  | "invalid";

export type EnrolOutcome =
  | "enrolled"
  | "already_enrolled"
  | "not_a_user"
  | "invalid";

export type ResultOutcome = InviteOutcome | EnrolOutcome;

export interface InviteResult {
  email: string;
  status: InviteOutcome;
  invitationId?: string;
  userId?: string;
  expiresAt?: string;
}

export interface CreateInvitationsResponse {
  batchId: string;
  results: InviteResult[];
  summary: Record<InviteOutcome, number>;
}

export interface EnrolResult {
  status: EnrolOutcome;
  email?: string;
  userId?: string;
}

export interface AddEnrollmentsResponse {
  results: EnrolResult[];
  enrolled: number;
  alreadyEnrolled: number;
  notFoundEmails: string[];
  summary: Record<EnrolOutcome, number>;
}

export interface Invitation {
  invitationId: string;
  email: string;
  batchId: string;
  role: string;
  status: InvitationStatus;
  invitedBy: string;
  invitedAt: string;
  lastSentAt: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  batchTitle: string | null;
  batchSlug: string | null;
}

export interface ResendInvitationResult extends Invitation {
  resent: boolean;
  revived: boolean;
}

export interface RevokeInvitationResult extends Invitation {
  alreadyRevoked: boolean;
}

export interface GetLinkResult extends Invitation {
  acceptUrl: string;
  revived: boolean;
}

export interface InvitationsResponse {
  data: Invitation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SubmissionRow {
  key: string;
  email: string;
  status: ResultOutcome;
  label: string;
}
