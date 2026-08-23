"use client";

import { useQuery } from "@tanstack/react-query";
import { studyPlanApi } from "@/lib/api/services/study-plan";

export function useLectureSummary(lessonId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["lecture-summary", lessonId],
    queryFn: () => studyPlanApi.getLectureSummary(lessonId!),
    enabled: !!lessonId && enabled,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
