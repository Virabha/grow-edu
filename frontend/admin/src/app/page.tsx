import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/theme-toggle";

const siteUrl = siteConfig.url;
const siteName = siteConfig.name;

export const metadata: Metadata = {
  title: `${siteName} admin`,
  description: siteConfig.description,
  alternates: { canonical: siteUrl },
  robots: { index: false, follow: false },
};

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-[max(1.25rem,env(safe-area-inset-left))] py-3 pr-[max(1.25rem,env(safe-area-inset-right))]">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <Image
            src="/logo.png"
            alt="grotutor"
            width={32}
            height={32}
            className="rounded-md"
            priority
          />
          <span className="text-sm font-semibold tracking-tight">
            grotutor / admin
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <ModeToggle />
          <Button asChild size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-[max(1.25rem,env(safe-area-inset-left))] py-16 pr-[max(1.25rem,env(safe-area-inset-right))]">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Staff console
        </p>
        <h1 className="mt-2 max-w-md text-center text-2xl font-semibold tracking-tight">
          Batches, catalogue, and payments from one desk.
        </h1>
        <p className="mt-2 max-w-sm text-center text-sm text-muted-foreground">
          Instructors, corporate admins, and platform staff sign in here.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/signup">Apply for access</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
