"use client";
import { GraduationCap, Users } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { StatCard } from "@/components/ui/stat-card";
import { StatsCardSkeleton } from "@/components/cards/stats-card-skeleton";

import { useUsers } from "@/features/users/hooks/use-users";
import { useAuthStore } from "@/lib/store/auth-store";
import { useProfile } from "@/features/profile/hooks/use-profile";

export default function CorporateDashboardPage() {
  const { user } = useAuthStore();
  const { data: profile } = useProfile();
  const { data: usersData, isLoading: usersLoading } = useUsers({
    enabled: true,
    filters: { limit: 100 },
  });

  const users = usersData?.data ?? [];
  const firstName = profile?.firstName || user?.firstName || "Admin";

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
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            {users.length > 0
              ? `${users.length} team member${users.length === 1 ? "" : "s"} in your organisation.`
              : "No team members yet — invite your first learner to get started."}
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Your team
          </h2>
          {usersLoading ? (
            <div className="grid gap-3 md:grid-cols-2">
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <StatCard
                title="Team members"
                description="In your organisation"
                value={users.length}
                icon={Users}
              />
              <StatCard
                title="Batches available"
                description="Open for enrolment"
                value="—"
                icon={GraduationCap}
              />
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Enrolments
          </h2>
          <div className="rounded-md border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">
              Enrolment details are managed per-batch. Navigate to a batch to view or manage your team&apos;s access.
            </p>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
