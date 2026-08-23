"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardCheck, Clock, UserCheck } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useReviewQueue } from "@/features/course-review/hooks/use-course-review";

function waitingFor(submittedAt: string | null): string {
  if (!submittedAt) return "just now";
  const hours = Math.floor(
    (Date.now() - new Date(submittedAt).getTime()) / 3_600_000,
  );
  if (hours < 1) return "less than an hour";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
}

export default function CourseReviewQueuePage() {
  const [scope, setScope] = useState<"all" | "mine">("all");
  const { data, isLoading } = useReviewQueue(scope === "mine");

  const items = data ?? [];

  return (
    <PageLayout
      subtitle="Catalogue"
      header="Course review queue"
      description="Courses their authors have sent for sign-off. Open one to read it before you decide."
      actions={
        <Tabs value={scope} onValueChange={(v) => setScope(v as typeof scope)}>
          <TabsList className="h-8">
            <TabsTrigger value="all" className="text-xs">
              Everything
            </TabsTrigger>
            <TabsTrigger value="mine" className="text-xs">
              Assigned to me
            </TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title={
            scope === "mine"
              ? "Nothing is routed to you"
              : "Nothing is waiting for review"
          }
          description={
            scope === "mine"
              ? "Courses assigned specifically to you will show up here."
              : "When an author sends a course for sign-off it lands here."
          }
          icon={<ClipboardCheck className="h-12 w-12" />}
        />
      ) : (
        <div className="space-y-3">
          {items.map((entry) => (
            <Card key={entry.batchId} className="overflow-hidden">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-display text-sm font-semibold">
                      {entry.title}
                    </h3>
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-100 text-amber-800"
                    >
                      In review
                    </Badge>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="size-3" />
                      Sent by {entry.submittedByName ?? "an author"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      Waiting {waitingFor(entry.submittedAt)}
                    </span>
                  </div>

                  {entry.reviewNotes && (
                    <p className="mt-2 line-clamp-2 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">
                      {entry.reviewNotes}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-muted-foreground">
                      Can review:
                    </span>
                    {entry.reviewers.length === 0 ? (
                      <Badge variant="outline" className="text-[10px]">
                        Any admin
                      </Badge>
                    ) : (
                      entry.reviewers.map((reviewer) => (
                        <Badge
                          key={reviewer.reviewerId}
                          variant="outline"
                          className="text-[10px]"
                        >
                          {reviewer.name}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <Button asChild size="sm" className="shrink-0">
                  <Link href={`/admin/courses/review/${entry.batchId}`}>
                    Review it
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageLayout>
  );
}
