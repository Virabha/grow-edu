export const ROLE_HOME: Record<string, string> = {
  PLATFORM_ADMIN: "/admin/dashboard",
  INSTRUCTOR: "/instructor/dashboard",
  CORPORATE_ADMIN: "/corporate/dashboard",
};

export const HOME_ALIASES = [
  "/dashboard",
  "/admin",
  "/instructor",
  "/corporate",
  "/admin/dashboard",
  "/instructor/dashboard",
  "/corporate/dashboard",
] as const;

export const ROLE_PREFIXES: Record<string, string[]> = {
  INSTRUCTOR: ["/instructor", "/admin/batches", "/admin/coding"],
  CORPORATE_ADMIN: ["/corporate"],
  PLATFORM_ADMIN: ["/admin", "/instructor"],
};

export function dashboardForRole(role: string): string {
  return ROLE_HOME[role] ?? "/admin/dashboard";
}

export function staffHomeForRole(role: string): string | undefined {
  return ROLE_HOME[role];
}

export function isHomeAlias(pathname: string): boolean {
  return (HOME_ALIASES as readonly string[]).includes(pathname);
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function roleAllowsPath(role: string, pathname: string): boolean {
  if (isHomeAlias(pathname)) return true;
  const allowed = ROLE_PREFIXES[role];
  if (!allowed) return false;
  return allowed.some((prefix) => matchesPrefix(pathname, prefix));
}

export function resolvePostLoginPath(
  role: string,
  redirect: string | null | undefined,
): string {
  const home = dashboardForRole(role);
  if (!redirect) return home;
  if (!redirect.startsWith("/") || redirect.startsWith("//")) return home;
  if (isHomeAlias(redirect) || redirect === "/") return home;
  if (!roleAllowsPath(role, redirect)) return home;
  return redirect;
}

export function persistAuthCookie(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("admin-auth-token", token);
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `admin-auth-token=${encodeURIComponent(token)}; expires=${expires.toUTCString()}; path=/; SameSite=Lax${secure}`;
}
