import type {
  BatchDeliveryMode,
  BatchSession,
  BatchTeacher,
} from "@/lib/api/services/batches";

export const JOIN_WINDOW_MS = 15 * 60 * 1000;

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function sessionIsJoinable(s: BatchSession): boolean {
  if (s.type !== "LIVE" || !s.scheduledStartAt || !s.scheduledEndAt) return false;
  const now = Date.now();
  const start = new Date(s.scheduledStartAt).getTime();
  const end = new Date(s.scheduledEndAt).getTime();
  return now >= start - JOIN_WINDOW_MS && now <= end;
}

export function isUpcoming(s: BatchSession): boolean {
  if (s.type !== "LIVE" || !s.scheduledStartAt) return false;
  return new Date(s.scheduledStartAt).getTime() > Date.now() - JOIN_WINDOW_MS;
}

export function teacherDisplayName(t: BatchTeacher): string {
  const parts = [t.firstName, t.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : t.email;
}

export function teacherInitials(t: BatchTeacher): string {
  const first = t.firstName?.charAt(0) ?? "";
  const last = t.lastName?.charAt(0) ?? "";
  return (first + last).toUpperCase() || "?";
}

export function deliveryModeLabel(mode: BatchDeliveryMode): string {
  if (mode === "LIVE") return "Live classes";
  if (mode === "RECORDED") return "Self-paced";
  return "Live + recorded";
}

export function teacherRoleLabel(role: BatchTeacher["role"]): string {
  if (role === "LEAD") return "Lead instructor";
  if (role === "SUBJECT") return "Subject expert";
  return "Teaching assistant";
}

export function leadTeachers(teachers: BatchTeacher[]): BatchTeacher[] {
  const main = teachers.filter((t) => t.role === "LEAD" || t.role === "SUBJECT");
  return main.length > 0 ? main : teachers;
}

export function catalogHeroImage(src?: string | null): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("https://") || src.startsWith("http://")) return src;
  if (src.startsWith("/images/")) return src;
  return undefined;
}

export function batchInclusions(mode: BatchDeliveryMode): string[] {
  const shared = [
    "Practice, notes and references",
    "Tests with auto-grading",
    "Instructor doubt support",
  ];
  if (mode === "RECORDED") return ["Recorded lecture library", ...shared];
  if (mode === "LIVE") return ["Scheduled live classes", "Recorded lecture library", ...shared];
  return ["Scheduled live classes", "Recorded lecture library", ...shared];
}

export function formatSchedule(
  startDate: string | null,
  endDate: string | null,
): string {
  if (startDate && endDate) {
    return `${formatDate(startDate)} – ${formatDate(endDate)}`;
  }
  if (startDate) return `From ${formatDate(startDate)}`;
  if (endDate) return `Until ${formatDate(endDate)}`;
  return "Self-paced";
}
