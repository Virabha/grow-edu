"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface CourseLanguage {
  id: string;
  name: string;
  code: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CourseLevel extends CourseLanguage {
  description: string | null;
}

interface Paged<T> {
  data?: T[];
}

async function listActive<T extends { isActive: boolean }>(
  path: string,
): Promise<T[]> {
  const { data } = await apiClient.get<Paged<T> | T[]>(path, {
    params: { limit: 100 },
  });
  const rows = Array.isArray(data) ? data : (data.data ?? []);
  return rows.filter((row) => row.isActive);
}

export function useCourseLanguages() {
  return useQuery({
    queryKey: ["course-languages", "active"],
    queryFn: () => listActive<CourseLanguage>("/course-languages"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCourseLevels() {
  return useQuery({
    queryKey: ["course-levels", "active"],
    queryFn: () => listActive<CourseLevel>("/course-levels"),
    staleTime: 5 * 60 * 1000,
  });
}
