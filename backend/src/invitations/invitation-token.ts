import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;

export const INVITE_TOKEN_MIN_LENGTH = 20;

export function issueInvitationToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  if (value.length === 0 || value.length > 254) return false;
  return EMAIL_PATTERN.test(value);
}
