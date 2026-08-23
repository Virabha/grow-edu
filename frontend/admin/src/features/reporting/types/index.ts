export interface ReportPalette {
  dimensions: string[];
  measures: string[];
}

export type ReportRow = Record<string, string | number | null>;

export interface ReportDefinition {
  dimensions: string[];
  measures: string[];
  fromDate?: string;
  toDate?: string;
}

export interface SavedReport {
  reportId: string;
  title: string;
  createdBy: string;
  definition: ReportDefinition;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  owned: boolean;
}

export type FunnelStageKind =
  | "PAGE_VIEW"
  | "CATALOGUE_VIEW"
  | "CHECKOUT_START"
  | "CHECKOUT_COMPLETE";

export interface FunnelStage {
  kind: FunnelStageKind;
  count: number | null;
}

export interface FunnelResult {
  stages: FunnelStage[];
  source: string | null;
  fromDate: string | null;
  toDate: string | null;
}

export interface RetentionCohortRow {
  cohortMonth: string;
  source: string | null;
  companyId: string | null;
  periodOffset: number;
  activeCount: number;
  computedAt: string;
}

export interface InstructorStat {
  instructorId: string;
  name: string | null;
  batchCount: number;
  attendanceRate: number | null;
  completionRate: number | null;
  avgDoubtResponseSeconds: number | null;
}

export interface ReportSchedule {
  scheduleId: string;
  contractId: string;
  recipientId: string;
  reportType: string;
  cadence: string;
  nextRunAt: string;
  lastRunAt: string | null;
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportShare {
  shareId: string;
  reportId: string;
  grantedTo: string;
  grantedBy: string;
  createdAt: string;
  revokedAt: string | null;
}

export type ScheduleCadence = "DAILY" | "WEEKLY" | "MONTHLY";

export interface RunReportInput {
  dimensions: string[];
  measures: string[];
  fromDate?: string;
  toDate?: string;
}

export interface SaveReportInput {
  title: string;
  dimensions: string[];
  measures: string[];
  fromDate?: string;
  toDate?: string;
}

export interface FunnelFilters {
  fromDate?: string;
  toDate?: string;
  source?: string;
}

export interface InstructorFilters {
  fromDate?: string;
  toDate?: string;
}
