"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export type ReadinessStep = "basic" | "more" | "curriculum" | "publish";

export interface MissingRequirement {
  field: string;
  step: ReadinessStep;
  message: string;
  blocksSubmission: boolean;
}

export interface Readiness {
  ready: boolean;
  submittable: boolean;
  missing: MissingRequirement[];
}

export const readinessKeys = {
  all: ["courses", "readiness"] as const,
  detail: (batchId: string) => ["courses", "readiness", batchId] as const,
};

export const STEP_INDEX: Record<ReadinessStep, number> = {
  basic: 1,
  more: 2,
  curriculum: 3,
  publish: 4,
};

export const STEP_LABEL: Record<ReadinessStep, string> = {
  basic: "Basic info",
  more: "More info",
  curriculum: "Curriculum",
  publish: "Publish",
};

export function useCourseReadiness(batchId: string | null) {
  return useQuery({
    queryKey: readinessKeys.detail(batchId ?? ""),
    queryFn: () =>
      apiClient
        .get<Readiness>(`/admin/courses/${batchId}/readiness`)
        .then((r) => r.data),
    enabled: !!batchId,
  });
}
