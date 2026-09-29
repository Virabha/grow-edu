"use client";
import { useEffect } from "react";
import { GraduationCap, Users } from "lucide-react";
import Link from "next/link";

import { PageLayout } from "@/components/layout/page-layout";
import { StatCard } from "@/components/ui/stat-card";
import { StatsCardSkeleton } from "@/components/cards/stats-card-skeleton";
import { useAuthStore } from "@/lib/store/auth-store";
import { useProfile } from "@/features/profile/hooks/use-profile";
import { useMyContracts } from "@/features/corporate/hooks/use-corporate";

function formatRole(role: string): string {
  if (role === "CORPORATE_ADMIN") return "Corporate admin";
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CorporateDashboardPage() {
  const { user } = useAuthStore();
  const { data: profile } = useProfile();
  const { data: contracts, isLoading: contractsLoading } = useMyContracts();

  useEffect(() => {
    document.title = "Dashboard · Corporate · grotutor";
  }, []);

  const firstName = profile?.firstName || user?.firstName || "Admin";

  const totalClaimed = contracts?.reduce((sum, c) => sum + c.seatsClaimed, 0) ?? 0;
  const uniqueBatches = new Set(
    contracts?.flatMap((c) => c.batches.map((b) => b.batchId)) ?? [],
  );
  const batchCount = uniqueBatches.size;

  const roleLabel = user?.role ? formatRole(user.role) : "";

  return (
    <PageLayout
      header="Dashboard"
      description="Your team's learning at a glance."
    >
      <div className="space-y-6">
        <section className="rounded-md border border-border bg-card px-4 py-3">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Welcome back
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">
            Hello, {firstName}.
          </h2>
          {roleLabel && (
            <p className="mt-0.5 text-xs text-muted-foreground">{roleLabel}</p>
          )}
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            {contractsLoading
              ? "Loading your organisation data…"
              : totalClaimed > 0
              ? `${totalClaimed} seat${totalClaimed === 1 ? "" : "s"} claimed across your contracts.`
              : "No seats claimed yet — add learners to get started."}
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Your team
          </h2>
          {contractsLoading ? (
            <div className="grid gap-3 md:grid-cols-2">
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <Link href="/corporate/users" className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <StatCard
                  title="Team members"
                  description="Seats claimed"
                  value={totalClaimed}
                  icon={Users}
                />
              </Link>
              <Link href="/corporate/batches" className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <StatCard
                  title="Batches available"
                  description="Across your contracts"
                  value={batchCount === 0 ? "—" : batchCount}
                  icon={GraduationCap}
                />
              </Link>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Enrolments
          </h2>
          <div className="rounded-md border border-border bg-card p-5">
            {contractsLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : !contracts || contracts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No contracts yet. Once grotutor records a contract for your organisation, enrolment details appear here.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {contracts.length} contract{contracts.length === 1 ? "" : "s"} active.{" "}
                <Link href="/corporate/enrollments" className="text-primary underline-offset-4 hover:underline">
                  View enrolments →
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
