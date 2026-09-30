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
  const isLearn = pathname.includes("/learn");

  if (isIde) return <>{children}</>;

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden">
      {isLearn ? null : (
        <div className="shrink-0">
          <Header />
        </div>
      )}
      <main
        className={
          isLearn
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : "flex min-h-0 flex-1 flex-col overflow-hidden pb-[var(--learner-tabbar-offset)] lg:pb-0"
        }
      >
        {children}
      </main>
    </div>
  );
}
