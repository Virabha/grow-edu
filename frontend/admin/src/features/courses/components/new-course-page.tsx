"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import type { BatchDeliveryMode } from "@/features/batches/types";
import { CreateCourseForm } from "./create-course-form";

function deliveryFromQuery(value: string | undefined): BatchDeliveryMode {
  if (value === "LIVE" || value === "HYBRID") return value;
  return "RECORDED";
}

export function NewCoursePage({ delivery }: { delivery?: string }) {
  const requested = deliveryFromQuery(delivery);
  const cohort = requested !== "RECORDED";

  return (
    <PageLayout
      header={
        requested === "LIVE"
          ? "Create a live batch"
          : requested === "HYBRID"
            ? "Create a hybrid batch"
            : "Create a course"
      }
      description={
        cohort
          ? "Title first. Dates and classes come next."
          : "Title first — fill the rest as you go."
      }
      actions={
        <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
          <Link href={cohort ? `/admin/courses?delivery=${requested}` : "/admin/courses"}>
            <ArrowLeft className="size-3.5" />
            {requested === "LIVE"
              ? "Live batches"
              : requested === "HYBRID"
                ? "Hybrid batches"
                : "All courses"}
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-lg min-w-0">
        <div className="overflow-hidden rounded-md border border-border bg-card shadow-sm">
          <CreateCourseForm initialDelivery={requested} />
        </div>
      </div>
    </PageLayout>
  );
}
