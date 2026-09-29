"use client";

import { usePathname } from "next/navigation";

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/join",
];

export function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthPage = AUTH_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  if (isAuthPage) return <>{children}</>;

  return (
    <div className="relative flex min-h-dvh flex-col">
      {header}
      <main className="flex-1">{children}</main>
      {footer}
    </div>
  );
}
