"use client";

import { use } from "react";
import { CourseEditorPage } from "@/features/courses/components/course-editor-page";

export default function ReviewCoursePage(props: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(props.params);

  return (
    <CourseEditorPage
      batchId={batchId}
      backHref="/admin/courses/review"
      backLabel="Review queue"
      subtitle="Review"
      mode="review"
    />
  );
}
