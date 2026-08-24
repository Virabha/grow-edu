import type { BatchSessionJoin } from "../types";

const SAFE_MEETING_PROTOCOLS = new Set(["http:", "https:"]);

export function staffSessionJoinHref(
  batchId: string,
  sessionId: string,
): string {
  return `/admin/batches/${encodeURIComponent(batchId)}/sessions/${encodeURIComponent(sessionId)}/join`;
}

export function authenticatedMeetingUrl(join: BatchSessionJoin): string {
  const target = new URL(join.joinUrl);

  if (!SAFE_MEETING_PROTOCOLS.has(target.protocol)) {
    throw new Error("This meeting link uses an unsupported protocol");
  }

  if (join.token) {
    target.searchParams.set("jwt", join.token);
  }

  return target.toString();
}
