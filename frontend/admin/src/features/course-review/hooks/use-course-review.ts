"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query-keys";
import {
  apiErrorCode,
  courseNotReadyToastMessage,
} from "@/features/courses/lib/course-not-ready";
import { readinessKeys } from "@/features/courses/hooks/use-course-readiness";
import { courseReviewApi } from "../api/course-review.api";
import type {
  CreateCommentPayload,
  ReviewDecisionPayload,
  SubmitForReviewPayload,
} from "../types";

const reviewKeys = {
  queue: (mine: boolean) => ["course-review", "queue", mine] as const,
  reviewers: (batchId: string) =>
    ["course-review", "reviewers", batchId] as const,
  history: (batchId: string) => ["course-review", "history", batchId] as const,
  comments: (batchId: string) =>
    ["course-review", "comments", batchId] as const,
};

function useRefresh() {
  const qc = useQueryClient();
  return (batchId?: string) => {
    qc.invalidateQueries({ queryKey: ["course-review"] });
    qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
    qc.invalidateQueries({ queryKey: readinessKeys.all });
    if (batchId) {
      qc.invalidateQueries({ queryKey: queryKeys.batches.detail(batchId) });
      qc.invalidateQueries({ queryKey: readinessKeys.detail(batchId) });
    }
  };
}

export function useReviewQueue(mine = false) {
  return useQuery({
    queryKey: reviewKeys.queue(mine),
    queryFn: () => courseReviewApi.queue(mine),
  });
}

export function useCourseReviewers(batchId: string | null) {
  return useQuery({
    queryKey: reviewKeys.reviewers(batchId ?? ""),
    queryFn: () => courseReviewApi.reviewers(batchId!),
    enabled: !!batchId,
  });
}

export function useReviewHistory(batchId: string | null) {
  return useQuery({
    queryKey: reviewKeys.history(batchId ?? ""),
    queryFn: () => courseReviewApi.history(batchId!),
    enabled: !!batchId,
  });
}

export function useReviewComments(batchId: string | null) {
  return useQuery({
    queryKey: reviewKeys.comments(batchId ?? ""),
    queryFn: () => courseReviewApi.comments(batchId!),
    enabled: !!batchId,
  });
}

export function useAddReviewComment() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      payload,
    }: {
      batchId: string;
      payload: CreateCommentPayload;
    }) => courseReviewApi.addComment(batchId, payload),
    onSuccess: (_data, { batchId }) => {
      refresh(batchId);
      toast.success("Note added");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not add the note").message),
  });
}

export function useResolveReviewComment() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      commentId,
      reopen,
    }: {
      batchId: string;
      commentId: string;
      reopen?: boolean;
    }) =>
      reopen
        ? courseReviewApi.reopenComment(batchId, commentId)
        : courseReviewApi.resolveComment(batchId, commentId),
    onSuccess: (_data, { batchId }) => refresh(batchId),
    onError: (err) =>
      toast.error(getApiError(err, "Could not update the note").message),
  });
}

export function useDeleteReviewComment() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      commentId,
    }: {
      batchId: string;
      commentId: string;
    }) => courseReviewApi.removeComment(batchId, commentId),
    onSuccess: (_data, { batchId }) => {
      refresh(batchId);
      toast.success("Note deleted");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not delete the note").message),
  });
}

export function useSubmitForReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      payload,
    }: {
      batchId: string;
      payload: SubmitForReviewPayload;
    }) => courseReviewApi.submit(batchId, payload),
    onSuccess: (_data, { batchId }) => {
      refresh(batchId);
      toast.success("Sent for review");
    },
    onError: (err) => {
      if (apiErrorCode(err) === "NO_CHANGES_SINCE_REVIEW") return;
      toast.error(
        courseNotReadyToastMessage(
          err,
          getApiError(err, "Could not send for review").message,
        ),
      );
    },
  });
}

export function useWithdrawReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ batchId, notes }: { batchId: string; notes?: string }) =>
      courseReviewApi.withdraw(batchId, notes),
    onSuccess: (_data, { batchId }) => {
      refresh(batchId);
      toast.success("Pulled back out of review");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not withdraw").message),
  });
}

export function useReviewDecision() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      payload,
    }: {
      batchId: string;
      payload: ReviewDecisionPayload;
    }) => courseReviewApi.decide(batchId, payload),
    onSuccess: (_data, { batchId, payload }) => {
      refresh(batchId);
      toast.success(
        payload.decision === "APPROVE"
          ? payload.publishNow
            ? "Approved and published"
            : "Approved"
          : "Sent back to the author",
      );
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not record the decision").message),
  });
}

export function usePublishCourse() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (batchId: string) => courseReviewApi.publish(batchId),
    onSuccess: (_data, batchId) => {
      refresh(batchId);
      toast.success("Published");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not publish").message),
  });
}

export function useUnpublishCourse() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (batchId: string) => courseReviewApi.unpublish(batchId),
    onSuccess: (_data, batchId) => {
      refresh(batchId);
      toast.success("Taken off the catalogue");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not unpublish").message),
  });
}

export function useSetCourseActive() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      isActive,
      reason,
    }: {
      batchId: string;
      isActive: boolean;
      reason?: string;
    }) => courseReviewApi.setActive(batchId, isActive, reason),
    onSuccess: (_data, { batchId, isActive }) => {
      refresh(batchId);
      toast.success(isActive ? "Course is active" : "Course is now inactive");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not change activation").message),
  });
}

export function useAssignReviewers() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      batchId,
      reviewerIds,
    }: {
      batchId: string;
      reviewerIds: string[];
    }) => courseReviewApi.assignReviewers(batchId, reviewerIds),
    onSuccess: (_data, { batchId }) => {
      refresh(batchId);
      toast.success("Reviewers updated");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not set reviewers").message),
  });
}
