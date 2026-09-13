"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/landing/header";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isIde = /^\/coding\/[^/]+$/.test(pathname);

  if (isIde) return <>{children}</>;

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden">
      <div className="shrink-0">
        <Header />
      </div>
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
