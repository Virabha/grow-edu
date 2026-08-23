"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CourseWizard } from "@/features/courses/components/course-wizard";

export default function NewCoursePage() {
  return (
    <PageLayout
      subtitle="Courses"
      header="Create a course"
      description="Self-paced, recorded curriculum — no fixed schedule required."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/batches">
            <ArrowLeft className="size-3.5 mr-1.5" />
            All batches
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card shadow-sm">
        <CourseWizard />
      </div>
    </PageLayout>
  );
}
