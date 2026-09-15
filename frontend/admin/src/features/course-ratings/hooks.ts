"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { explain } from "@/lib/api/explain";
import { courseRatingsApi } from "./api";
import type { ListRatingsParams } from "./api";

const keys = {
  all: () => ["course-ratings"] as const,
  list: (params: ListRatingsParams) =>
    [...keys.all(), "list", params] as const,
};

export function useCourseRatings(params: ListRatingsParams) {
  return useQuery({
    queryKey: keys.list(params),
    queryFn: () => courseRatingsApi.list(params),
  });
}

export function useHideRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ratingId, reason }: { ratingId: string; reason: string }) =>
      courseRatingsApi.hide(ratingId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.all() });
      toast.success("Review hidden");
    },
    onError: (err) => toast.error(explain(err, "Could not hide the review")),
  });
}

export function usePublishRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ratingId: string) => courseRatingsApi.publish(ratingId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.all() });
      toast.success("Review published");
    },
    onError: (err) =>
      toast.error(explain(err, "Could not publish the review")),
  });
}

export function useReplyToRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      ratingId,
      body,
    }: {
      ratingId: string;
      body: string;
    }) => courseRatingsApi.reply(ratingId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.all() });
      toast.success("Reply posted");
    },
    onError: (err) =>
      toast.error(explain(err, "Could not post the reply")),
  });
}
