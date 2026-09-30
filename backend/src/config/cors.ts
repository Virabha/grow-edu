import type { NextFunction, Request, RequestHandler, Response } from "express";

export const CORS_ALLOWED_METHODS = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
] as const;

export const CORS_ALLOWED_HEADERS = [
  "Authorization",
  "Content-Type",
  "Accept",
  "X-Requested-With",
  "Idempotency-Key",
] as const;

export const CORS_MAX_AGE_SECONDS = 86400;

export interface CorsPolicy {
  allowedOrigins: string[];
  allowAnyOrigin: boolean;
}

export function normaliseOrigin(value: string): string | null {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed === "") return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function parseOriginList(raw: string | undefined | null): string[] {
  if (raw === undefined || raw === null) return [];
  const origins: string[] = [];
  for (const part of raw.split(",")) {
    if (part.includes("*")) continue;
    const origin = normaliseOrigin(part);
    if (origin !== null && !origins.includes(origin)) origins.push(origin);
  }
  return origins;
}

export function isOriginAllowed(
  policy: CorsPolicy,
  origin: string | undefined,
): boolean {
  if (origin === undefined) return false;
  const normalised = normaliseOrigin(origin);
  if (normalised === null) return false;
  if (policy.allowedOrigins.includes(normalised)) return true;
  return policy.allowAnyOrigin;
}

export function createCorsMiddleware(policy: CorsPolicy): RequestHandler {
  return function corsMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    res.vary("Origin");

    const rawOrigin = req.headers.origin;
    const origin = typeof rawOrigin === "string" ? rawOrigin : undefined;
    const allowed = isOriginAllowed(policy, origin);

    if (allowed && origin !== undefined) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }

    const isPreflight =
      req.method === "OPTIONS" &&
      typeof req.headers["access-control-request-method"] === "string";

    if (!isPreflight) {
      next();
      return;
    }

    if (allowed) {
      res.setHeader(
        "Access-Control-Allow-Methods",
        CORS_ALLOWED_METHODS.join(","),
      );
      const requestedHeaders = req.headers["access-control-request-headers"];
      res.setHeader(
        "Access-Control-Allow-Headers",
        typeof requestedHeaders === "string" && requestedHeaders.trim() !== ""
          ? requestedHeaders
          : CORS_ALLOWED_HEADERS.join(","),
      );
      res.setHeader("Access-Control-Max-Age", String(CORS_MAX_AGE_SECONDS));
      res.vary("Access-Control-Request-Headers");
    }

    res.statusCode = 204;
    res.setHeader("Content-Length", "0");
    res.end();
  };
}
