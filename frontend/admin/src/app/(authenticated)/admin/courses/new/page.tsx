"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreateCourseForm } from "@/features/courses/components/create-course-form";

export default function NewCoursePage() {
  return (
    <PageLayout
      header="Create a course"
      description="Title first — fill the rest as you go."
      actions={
        <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
          <Link href="/admin/courses">
            <ArrowLeft className="size-3.5" />
            All courses
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-lg min-w-0">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <CreateCourseForm />
        </div>
      </div>
    </PageLayout>
  );
}
