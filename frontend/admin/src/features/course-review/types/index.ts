import type { BatchStatus, CourseReviewState } from "@/features/batches/types";

export type ReviewEvent =
  | "SUBMITTED"
  | "APPROVED"
  | "CHANGES_REQUESTED"
  | "WITHDRAWN"
  | "PUBLISHED"
  | "UNPUBLISHED"
  | "ACTIVATED"
  | "DEACTIVATED";

export interface CourseReviewer {
  reviewerId: string;
  name: string;
  email: string;
}

export interface CourseLifecycle {
  batchId: string;
  title: string;
  slug: string;
  status: BatchStatus;
  reviewState: CourseReviewState;
  isActive: boolean;
  visibility: string;
  publishedAt: string | null;
  submittedBy: string | null;
  submittedAt: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  startDate: string;
  endDate: string;
  thumbnail: string | null;
  price: number;
  currency: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewQueueEntry extends CourseLifecycle {
  submittedByName: string | null;
  reviewers: CourseReviewer[];
}

export interface ReviewHistoryEntry {
  reviewEventId: string;
  event: ReviewEvent;
  actorId: string;
  actorName: string | null;
  actorRole: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ReviewComment {
  commentId: string;
  batchId: string;
  subjectId: string | null;
  subjectName: string | null;
  lessonId: string | null;
  lessonTitle: string | null;
  body: string;
  authorId: string;
  authorName: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  createdAt: string;
}

export interface CreateCommentPayload {
  body: string;
  subjectId?: string;
  lessonId?: string;
}

export interface SubmitForReviewPayload {
  notes?: string;
  reviewerIds?: string[];
  confirmNoChanges?: boolean;
}

export interface ReviewDecisionPayload {
  decision: "APPROVE" | "REQUEST_CHANGES";
  notes?: string;
  publishNow?: boolean;
}

export const REVIEW_STATE_LABELS: Record<CourseReviewState, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "In review",
  CHANGES_REQUESTED: "Changes requested",
  APPROVED: "Approved",
};

export const REVIEW_EVENT_LABELS: Record<ReviewEvent, string> = {
  SUBMITTED: "sent for review",
  APPROVED: "approved this course",
  CHANGES_REQUESTED: "asked for changes",
  WITHDRAWN: "withdrew the submission",
  PUBLISHED: "published the course",
  UNPUBLISHED: "took the course off the catalogue",
  ACTIVATED: "made the course active",
  DEACTIVATED: "made the course inactive",
};
