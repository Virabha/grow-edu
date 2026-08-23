"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reportingApi } from "../api/reporting.api";
import type {
  FunnelFilters,
  InstructorFilters,
  RunReportInput,
  SaveReportInput,
  ScheduleCadence,
} from "../types";

const reportingKeys = {
  all: () => ["reporting"] as const,
  palette: () => [...reportingKeys.all(), "palette"] as const,
  savedReports: () => [...reportingKeys.all(), "saved-reports"] as const,
  savedReportSchedule: (id: string) =>
    [...reportingKeys.all(), "saved-report-schedule", id] as const,
  funnel: (filters?: FunnelFilters) =>
    [...reportingKeys.all(), "funnel", filters] as const,
  retention: () => [...reportingKeys.all(), "retention"] as const,
  instructors: (filters?: InstructorFilters) =>
    [...reportingKeys.all(), "instructors", filters] as const,
};

export function useReportPalette() {
  return useQuery({
    queryKey: reportingKeys.palette(),
    queryFn: reportingApi.getPalette,
    staleTime: Infinity,
  });
}

export function useSavedReports() {
  return useQuery({
    queryKey: reportingKeys.savedReports(),
    queryFn: reportingApi.listSavedReports,
    staleTime: 30000,
  });
}

export function useSavedReportSchedule(reportId: string | null) {
  return useQuery({
    queryKey: reportingKeys.savedReportSchedule(reportId ?? ""),
    queryFn: () => reportingApi.getSavedReportSchedule(reportId ?? ""),
    enabled: !!reportId,
    staleTime: 30000,
  });
}

export function useFunnel(filters?: FunnelFilters) {
  return useQuery({
    queryKey: reportingKeys.funnel(filters),
    queryFn: () => reportingApi.getFunnel(filters),
    staleTime: 60000,
  });
}

export function useRetention() {
  return useQuery({
    queryKey: reportingKeys.retention(),
    queryFn: reportingApi.getRetention,
    staleTime: 60000,
  });
}

export function useInstructorComparison(filters?: InstructorFilters) {
  return useQuery({
    queryKey: reportingKeys.instructors(filters),
    queryFn: () => reportingApi.getInstructorComparison(filters),
    staleTime: 60000,
  });
}

export function useRunReport() {
  return useMutation({
    mutationFn: (input: RunReportInput) => reportingApi.runReport(input),
  });
}

export function useSaveReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveReportInput) => reportingApi.saveReport(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportingKeys.savedReports() });
    },
  });
}

export function useRunSavedReport() {
  return useMutation({
    mutationFn: (reportId: string) => reportingApi.runSavedReport(reportId),
  });
}

export function useDeleteSavedReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reportId: string) => reportingApi.deleteSavedReport(reportId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportingKeys.savedReports() });
    },
  });
}

export function useScheduleSavedReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reportId,
      cadence,
    }: {
      reportId: string;
      cadence: ScheduleCadence;
    }) => reportingApi.scheduleSavedReport(reportId, cadence),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: reportingKeys.savedReportSchedule(variables.reportId),
      });
    },
  });
}

export function useShareSavedReport() {
  return useMutation({
    mutationFn: ({
      reportId,
      grantedTo,
    }: {
      reportId: string;
      grantedTo: string;
    }) => reportingApi.shareSavedReport(reportId, grantedTo),
  });
}

export function useRevokeShare() {
  return useMutation({
    mutationFn: ({
      reportId,
      targetId,
    }: {
      reportId: string;
      targetId: string;
    }) => reportingApi.revokeShare(reportId, targetId),
  });
}
