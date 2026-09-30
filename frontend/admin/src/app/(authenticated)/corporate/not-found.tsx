import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Home, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Corporate page not found",
  description:
    "This corporate page does not exist, or your organisation does not have access to it.",
  robots: { index: false, follow: false },
};

export default function CorporateNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="mx-auto w-full max-w-lg text-center">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Corporate portal
        </span>
        <p className="mt-4 text-7xl font-bold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
          We could not find that page
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The link may be out of date, or the page belongs to an organisation
          other than yours. Nothing has gone wrong with your account.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild className="gap-2">
            <Link href="/corporate/dashboard">
              <Home className="size-4" aria-hidden="true" />
              Back to dashboard
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/corporate/users">
              <Users className="size-4" aria-hidden="true" />
              Users and seats
            </Link>
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/corporate/enrollments">
              <GraduationCap className="size-4" aria-hidden="true" />
              Enrolments
            </Link>
          </Button>
        </div>

        <div className="mt-8 border-t border-border pt-6">
          <p className="text-xs text-muted-foreground">
            Expected something here?{" "}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="text-primary underline-offset-4 hover:underline"
            >
              {siteConfig.supportEmail}
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
