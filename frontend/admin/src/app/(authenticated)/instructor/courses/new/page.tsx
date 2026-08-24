import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { CreateCourseForm } from "@/features/courses/components/create-course-form";

export default function InstructorNewCoursePage() {
  return (
    <PageLayout
      header="Create a course"
      description="Create a recorded course, then upload and organize its content."
      actions={
        <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
          <Link href="/instructor/courses">
            <ArrowLeft className="size-3.5" />
            Course library
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-lg min-w-0">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <CreateCourseForm
            editorBaseHref="/instructor/courses"
            recordedOnly
          />
        </div>
      </div>
    </PageLayout>
  );
}
