"use client";
import { GraduationCap, Users } from "lucide-react";
import Link from "next/link";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { StatsCardSkeleton } from "@/components/cards/stats-card-skeleton";
import { useAuthStore } from "@/lib/store/auth-store";
import { siteConfig } from "@/lib/site-config";
import { useProfile } from "@/features/profile/hooks/use-profile";
import {
  useMyContracts,
  type MyContract,
} from "@/features/corporate/hooks/use-corporate";

const CONTRACT_REQUEST_HREF = `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(
  "Corporate contract request",
)}`;

function formatRole(role: string): string {
  if (role === "CORPORATE_ADMIN") return "Corporate admin";
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatStatus(status: MyContract["status"]): string {
  return status.toLowerCase().replace(/_/g, " ");
}

type Entitlement =
  | { canAddUsers: true }
  | { canAddUsers: false; reason: string; step: "request" | "wait" | "manage" };

function entitlementOf(contracts: MyContract[] | undefined): Entitlement {
  if (!contracts || contracts.length === 0) {
    return {
      canAddUsers: false,
      reason:
        "No active contract — seats come from a contract, so there is nothing to assign yet.",
      step: "request",
    };
  }

  const live = contracts.filter(
    (c) => c.status === "ACTIVE" || c.status === "EXPIRING",
  );

  if (live.length === 0) {
    const statuses = Array.from(new Set(contracts.map((c) => formatStatus(c.status))));
    return {
      canAddUsers: false,
      reason: `Your contract${contracts.length === 1 ? " is" : "s are"} ${statuses.join(", ")}, so seats cannot be assigned.`,
      step: "wait",
    };
  }

  if (live.every((c) => c.seatsRemaining <= 0)) {
    return {
      canAddUsers: false,
      reason: "Every seat on your live contracts is claimed.",
      step: "manage",
    };
  }

  return { canAddUsers: true };
}

export default function CorporateDashboardPage() {
  const { user } = useAuthStore();
  const { data: profile } = useProfile();
  const { data: contracts, isLoading: contractsLoading } = useMyContracts();

  const firstName = profile?.firstName || user?.firstName || "Admin";

  const totalClaimed = contracts?.reduce((sum, c) => sum + c.seatsClaimed, 0) ?? 0;
  const uniqueBatches = new Set(
    contracts?.flatMap((c) => c.batches.map((b) => b.batchId)) ?? [],
  );
  const batchCount = uniqueBatches.size;

  const roleLabel = user?.role ? formatRole(user.role) : "";
  const entitlement = entitlementOf(contracts);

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
              : entitlement.canAddUsers
              ? "No seats claimed yet — add learners to get started."
              : entitlement.reason}
          </p>

          {!contractsLoading && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {entitlement.canAddUsers ? (
                <Button asChild size="sm">
                  <Link href="/corporate/users">Add users</Link>
                </Button>
              ) : entitlement.step === "request" ? (
                <Button asChild size="sm">
                  <a href={CONTRACT_REQUEST_HREF}>Request a contract</a>
                </Button>
              ) : entitlement.step === "manage" ? (
                <Button asChild size="sm" variant="outline">
                  <Link href="/corporate/users">Review claimed seats</Link>
                </Button>
              ) : (
                <Button asChild size="sm" variant="outline">
                  <Link href="/corporate/enrollments">View contract status</Link>
                </Button>
              )}
              {!entitlement.canAddUsers && (
                <span className="text-xs text-muted-foreground">
                  {entitlement.step === "request"
                    ? "grotutor records contracts for your organisation."
                    : entitlement.step === "manage"
                    ? "Free a seat by removing a member, or ask grotutor for more."
                    : "grotutor activates a contract once payment is confirmed."}
                </span>
              )}
            </div>
          )}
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
                {contracts.length} contract{contracts.length === 1 ? "" : "s"} on file.{" "}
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
