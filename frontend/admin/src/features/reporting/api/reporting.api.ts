import { axiosDelete, axiosGet, axiosPost } from "@/lib/api/client";
import type {
  FunnelFilters,
  FunnelResult,
  InstructorFilters,
  InstructorStat,
  ReportPalette,
  ReportRow,
  ReportSchedule,
  ReportShare,
  RetentionCohortRow,
  RunReportInput,
  SavedReport,
  SaveReportInput,
  ScheduleCadence,
} from "../types";

export const reportingApi = {
  getPalette: async (): Promise<ReportPalette> => {
    const res = await axiosGet<ReportPalette>("reports/palette");
    return res.data;
  },

  runReport: async (input: RunReportInput): Promise<ReportRow[]> => {
    const res = await axiosPost<ReportRow[]>("reports/run", input);
    return res.data;
  },

  saveReport: async (input: SaveReportInput): Promise<SavedReport> => {
    const res = await axiosPost<SavedReport>("reports/saved", input);
    return res.data;
  },

  listSavedReports: async (): Promise<SavedReport[]> => {
    const res = await axiosGet<SavedReport[]>("reports/saved");
    return res.data;
  },

  runSavedReport: async (reportId: string): Promise<ReportRow[]> => {
    const res = await axiosPost<ReportRow[]>(`reports/saved/${reportId}/run`);
    return res.data;
  },

  exportSavedReport: async (reportId: string): Promise<ReportRow[]> => {
    const res = await axiosGet<ReportRow[]>(`reports/saved/${reportId}/export`);
    return res.data;
  },

  scheduleSavedReport: async (
    reportId: string,
    cadence: ScheduleCadence,
  ): Promise<ReportSchedule> => {
    const res = await axiosPost<ReportSchedule>(
      `reports/saved/${reportId}/schedule`,
      { cadence },
    );
    return res.data;
  },

  getSavedReportSchedule: async (reportId: string): Promise<ReportSchedule> => {
    const res = await axiosGet<ReportSchedule>(
      `reports/saved/${reportId}/schedule`,
    );
    return res.data;
  },

  shareSavedReport: async (
    reportId: string,
    grantedTo: string,
  ): Promise<ReportShare> => {
    const res = await axiosPost<ReportShare>(
      `reports/saved/${reportId}/share`,
      { grantedTo },
    );
    return res.data;
  },

  revokeShare: async (reportId: string, targetId: string): Promise<void> => {
    await axiosDelete(`reports/saved/${reportId}/share/${targetId}`);
  },

  deleteSavedReport: async (reportId: string): Promise<void> => {
    await axiosDelete(`reports/saved/${reportId}`);
  },

  getFunnel: async (filters?: FunnelFilters): Promise<FunnelResult> => {
    const params: Record<string, string> = {};
    if (filters?.fromDate) params["fromDate"] = filters.fromDate;
    if (filters?.toDate) params["toDate"] = filters.toDate;
    if (filters?.source) params["source"] = filters.source;
    const res = await axiosGet<FunnelResult>("reports/funnel", params);
    return res.data;
  },

  getRetention: async (): Promise<RetentionCohortRow[]> => {
    const res = await axiosGet<RetentionCohortRow[]>("reports/retention");
    return res.data;
  },

  getInstructorComparison: async (
    filters?: InstructorFilters,
  ): Promise<InstructorStat[]> => {
    const params: Record<string, string> = {};
    if (filters?.fromDate) params["fromDate"] = filters.fromDate;
    if (filters?.toDate) params["toDate"] = filters.toDate;
    const res = await axiosGet<InstructorStat[]>("reports/instructors", params);
    return res.data;
  },
};
