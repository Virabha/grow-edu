import type { Notification, NotificationType } from "../types";

const PUBLISH_STEP_TYPES = new Set<NotificationType>([
  "COURSE_APPROVED",
  "COURSE_CHANGES_REQUESTED",
]);

const COURSE_EDIT_PATTERNS = [
  /^course-edit:([A-Za-z0-9._~-]+)$/,
  /^\/admin\/courses\/([^/?#]+)\/edit$/,
  /^\/instructor\/courses\/([^/?#]+)\/edit$/,
] as const;

const DOUBT_INBOX_PATTERN = /^\/instructor\/doubts\/?$/;

const LEARNER_APP_PREFIXES = [
  "/batches/",
  "/practice/",
  "/paths/",
  "/habits/",
  "/my-courses",
] as const;

export const INSTRUCTOR_NOTIFICATIONS_PATH = "/instructor/notifications";

function learnerAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_LEARNER_URL;
  const base = configured && configured !== "" ? configured : "http://localhost:6002";
  return base.replace(/\/$/, "");
}

function isLearnerAppPath(value: string): boolean {
  return LEARNER_APP_PREFIXES.some((prefix) => value.startsWith(prefix));
}

export type ResolvableNotification = Pick<Notification, "link" | "type"> & {
  batchId?: string | null;
};

export function notificationCentrePath(role: string | undefined): string | null {
  return role === "INSTRUCTOR" ? INSTRUCTOR_NOTIFICATIONS_PATH : null;
}

export function isInAppPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}

export function resolveNotificationLink(
  notification: ResolvableNotification,
  role: string | undefined,
): string | null {
  const raw = notification.link;
  if (raw === null || raw === undefined) return null;

  const link = raw.trim();
  if (link === "") return null;

  const withPublishStep = (url: string) =>
    PUBLISH_STEP_TYPES.has(notification.type) ? `${url}?step=publish` : url;

  const courseEditIdFor = (candidate: string): string | null => {
    for (const pattern of COURSE_EDIT_PATTERNS) {
      const matched = pattern.exec(candidate);
      if (matched === null) continue;
      const id = matched[1];
      if (id !== undefined && id !== "") return id;
    }
    return null;
  };

  const batchId = courseEditIdFor(link);
  if (batchId !== null) {
    return withPublishStep(
      role === "INSTRUCTOR"
        ? `/instructor/courses/${batchId}/edit`
        : `/admin/courses/${batchId}/edit`,
    );
  }

  if (DOUBT_INBOX_PATTERN.test(link)) {
    const doubtBatchId = notification.batchId;
    if (doubtBatchId === null || doubtBatchId === undefined || doubtBatchId === "") {
      return null;
    }
    return `/admin/batches/${doubtBatchId}`;
  }

  if (!isInAppPath(link)) return null;

  if (isLearnerAppPath(link)) return `${learnerAppOrigin()}${link}`;

  return link;
}
