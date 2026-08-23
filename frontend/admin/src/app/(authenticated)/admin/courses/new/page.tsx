"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreateCourseForm } from "@/features/courses/components/create-course-form";

export default function NewCoursePage() {
  return (
    <PageLayout
      subtitle="Courses"
      header="Create a course"
      description="Self-paced, recorded curriculum — no fixed schedule required."
      className="py-4 sm:py-5"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/courses">
            <ArrowLeft className="size-3.5 mr-1.5" />
            All courses
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card">
        <CreateCourseForm />
      </div>
    </PageLayout>
  );
}
