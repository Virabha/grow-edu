import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  isHomeAlias,
  roleAllowsPath,
  staffHomeForRole,
} from "@/lib/auth/access";

const AUTH_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verify-email-pending",
];

const LEARNER_APP_URL =
  process.env.NEXT_PUBLIC_LEARNER_URL?.replace(/\/$/, "") ||
  "http://localhost:6002";

function decodeJwtPayload(token: string): { role?: string; exp?: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    if (payload === undefined) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const decoded = Buffer.from(padded, "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function readAuthToken(request: NextRequest): string | undefined {
  const raw = request.cookies.get("admin-auth-token")?.value;
  if (!raw) return undefined;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = readAuthToken(request);
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  const isPublicRoot = pathname === "/";
  const isUnauthorizedPage = pathname === "/unauthorized";

  if (pathname.startsWith("/api") || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  if (!token) {
    if (isAuthRoute || isUnauthorizedPage || isPublicRoot) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "redirect",
      pathname + (request.nextUrl.search || ""),
    );
    return NextResponse.redirect(loginUrl);
  }

  const payload = decodeJwtPayload(token);
  const role = payload?.role;
  const isExpired = payload?.exp ? payload.exp * 1000 < Date.now() : false;

  if (!role || isExpired) {
    if (isAuthRoute || isUnauthorizedPage || isPublicRoot) {
      const response = NextResponse.next();
      if (isExpired) response.cookies.delete("admin-auth-token");
      return response;
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "redirect",
      pathname + (request.nextUrl.search || ""),
    );
    const response = NextResponse.redirect(loginUrl);
    if (isExpired) response.cookies.delete("admin-auth-token");
    return response;
  }

  if (role === "LEARNER") {
    return NextResponse.redirect(`${LEARNER_APP_URL}/my-courses`);
  }

  const dashboardRoute = staffHomeForRole(role);

  if (
    isAuthRoute ||
    isHomeAlias(pathname) ||
    isPublicRoot ||
    isUnauthorizedPage
  ) {
    if (dashboardRoute && pathname === dashboardRoute) {
      return NextResponse.next();
    }
    if (dashboardRoute) {
      return NextResponse.redirect(new URL(dashboardRoute, request.url));
    }
    if (isUnauthorizedPage || isPublicRoot || isAuthRoute) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  if (!roleAllowsPath(role, pathname)) {
    if (dashboardRoute) {
      return NextResponse.redirect(new URL(dashboardRoute, request.url));
    }
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4)$).*)",
  ],
};
