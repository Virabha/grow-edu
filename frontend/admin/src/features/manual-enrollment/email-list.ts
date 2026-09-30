const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_PREVIEW_LOOKUPS = 20;

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  if (value.length === 0 || value.length > 254) return false;
  return EMAIL_RE.test(value);
}

export interface ParsedEmail {
  email: string;
  valid: boolean;
}

export function parseEmailList(raw: string): ParsedEmail[] {
  const seen = new Set<string>();
  const parsed: ParsedEmail[] = [];
  for (const piece of raw.split(/[\s,;]+/)) {
    const email = normaliseEmail(piece);
    if (email.length === 0) continue;
    if (seen.has(email)) continue;
    seen.add(email);
    parsed.push({ email, valid: isValidEmail(email) });
  }
  return parsed;
}

export function validEmailsIn(parsed: ParsedEmail[]): string[] {
  return parsed.filter((p) => p.valid).map((p) => p.email);
}
