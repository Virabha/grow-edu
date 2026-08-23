import { apiClient } from "@/lib/api/client";
import type {
  CourseLifecycle,
  CourseReviewer,
  ReviewDecisionPayload,
  ReviewHistoryEntry,
  ReviewQueueEntry,
  SubmitForReviewPayload,
} from "../types";

const base = (batchId: string) => `/admin/courses/${batchId}`;

export const courseReviewApi = {
  queue: (mine = false) =>
    apiClient
      .get<ReviewQueueEntry[]>("/admin/courses/review-queue", {
        params: mine ? { mine: "true" } : undefined,
      })
      .then((r) => r.data),

  submit: (batchId: string, payload: SubmitForReviewPayload) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/submit-for-review`, payload)
      .then((r) => r.data),

  withdraw: (batchId: string, notes?: string) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/withdraw-review`, { notes })
      .then((r) => r.data),

  decide: (batchId: string, payload: ReviewDecisionPayload) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/review-decision`, payload)
      .then((r) => r.data),

  publish: (batchId: string) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/publish`, {})
      .then((r) => r.data),

  unpublish: (batchId: string) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/unpublish`, {})
      .then((r) => r.data),

  setActive: (batchId: string, isActive: boolean, reason?: string) =>
    apiClient
      .post<CourseLifecycle>(`${base(batchId)}/active`, { isActive, reason })
      .then((r) => r.data),

  reviewers: (batchId: string) =>
    apiClient
      .get<CourseReviewer[]>(`${base(batchId)}/reviewers`)
      .then((r) => r.data),

  assignReviewers: (batchId: string, reviewerIds: string[]) =>
    apiClient
      .put<CourseReviewer[]>(`${base(batchId)}/reviewers`, { reviewerIds })
      .then((r) => r.data),

  history: (batchId: string) =>
    apiClient
      .get<ReviewHistoryEntry[]>(`${base(batchId)}/review-history`)
      .then((r) => r.data),
};
