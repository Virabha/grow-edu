import type { BatchSessionJoin } from "../types";

export function staffSessionJoinHref(
  batchId: string,
  sessionId: string,
): string {
  return `/admin/batches/${encodeURIComponent(batchId)}/sessions/${encodeURIComponent(sessionId)}/join`;
}

export function authenticatedMeetingUrl(join: BatchSessionJoin): string {
  if (!isValidHttpsMeetingUrl(join.joinUrl)) {
    throw new Error(
      "Only secure HTTPS meeting links without embedded credentials can be opened",
    );
  }
  const target = new URL(join.joinUrl);

  if (join.token) {
    target.searchParams.set("jwt", join.token);
  }

  return target.toString();
}

export function isValidHttpsMeetingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" && url.username === "" && url.password === ""
    );
  } catch {
    return false;
  }
}
