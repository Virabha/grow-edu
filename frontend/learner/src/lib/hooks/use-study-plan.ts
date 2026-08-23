"use client";

import { useQuery } from "@tanstack/react-query";
import { studyPlanApi } from "@/lib/api/services/study-plan";

export function useStudyPlan(enabled = true) {
  return useQuery({
    queryKey: ["study-plan", "mine"],
    queryFn: () => studyPlanApi.getMine(),
    enabled,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}

export function useContinueLearning(enabled = true) {
  return useQuery({
    queryKey: ["study-plan", "continue-learning"],
    queryFn: () => studyPlanApi.getContinueLearning(),
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
}
