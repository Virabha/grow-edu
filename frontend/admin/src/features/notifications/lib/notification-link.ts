import type { Notification, NotificationType } from "../types";

const PUBLISH_STEP_TYPES = new Set<NotificationType>([
  "COURSE_APPROVED",
  "COURSE_CHANGES_REQUESTED",
]);

const COURSE_EDIT_PATTERNS = [
  /^course-edit:(?<id>[A-Za-z0-9._~-]+)$/,
  /^\/admin\/courses\/(?<id>[^/?#]+)\/edit$/,
  /^\/instructor\/courses\/(?<id>[^/?#]+)\/edit$/,
] as const;

export function isInAppPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}

export function resolveNotificationLink(
  notification: Pick<Notification, "link" | "type">,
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
      const id = pattern.exec(candidate)?.groups?.["id"];
      if (id !== undefined) return id;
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

  if (!isInAppPath(link)) return null;

  return link;
}
