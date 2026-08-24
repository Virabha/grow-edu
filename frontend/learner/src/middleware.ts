import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PATHS = [
  "/dashboard",
  "/profile",
  "/my-batches",
  "/my-courses",
  "/orders",
  "/quizzes",
  "/checkout",
  "/payment",
  "/coding",
  "/live-class",
];

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

const SIGNED_IN_HOME = "/dashboard";

function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    if (!payload) return null;
    const padded = payload + "=".repeat((4 - (payload.length % 4)) % 4);
    const decoded = Buffer.from(padded, "base64").toString("utf-8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isSameOriginPath(value: string | null): value is string {
  return value !== null && value.startsWith("/") && !value.startsWith("//");
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const token = request.cookies.get("learner-auth-token")?.value;

  const payload = token ? decodeJwtPayload(token) : null;
  const isExpired = payload?.exp ? payload.exp * 1000 < Date.now() : false;
  const hasValidToken = !!token && !!payload && !isExpired;

  const isAuthPath = AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isAuthPath) {
    if (!hasValidToken) {
      const response = NextResponse.next();
      if (token) response.cookies.delete("learner-auth-token");
      return response;
    }
    const requested = searchParams.get("redirect");
    const destination = isSameOriginPath(requested) ? requested : SIGNED_IN_HOME;
    return NextResponse.redirect(new URL(destination, request.url));
  }

  const isLearnRoute = /^\/courses\/[^/]+\/learn/.test(pathname);
  const isWatchRoute = /^\/(courses|batches)\/[^/]+\/watch/.test(pathname);
  const isProtected =
    isLearnRoute ||
    isWatchRoute ||
    PROTECTED_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    );

  if (isProtected && !hasValidToken) {
    const target = `${pathname}${request.nextUrl.search}`;
    const response = NextResponse.redirect(
      new URL(`/login?redirect=${encodeURIComponent(target)}`, request.url),
    );
    if (token) {
      response.cookies.delete("learner-auth-token");
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/my-batches/:path*",
    "/my-courses/:path*",
    "/orders/:path*",
    "/quizzes/:path*",
    "/checkout/:path*",
    "/payment/:path*",
    "/coding",
    "/coding/:path*",
    "/live-class/:path*",
    "/courses/:path*/learn",
    "/courses/:path*/watch",
    "/batches/:path*/watch",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
  ],
};
