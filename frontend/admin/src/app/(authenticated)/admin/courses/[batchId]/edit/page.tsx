"use client";

import { use } from "react";
import { CourseEditorPage } from "@/features/courses/components/course-editor-page";

export default function EditCoursePage(props: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(props.params);

  return (
    <CourseEditorPage
      batchId={batchId}
      backHref="/admin/courses"
      backLabel="All courses"
      classesHref={`/admin/batches/${batchId}`}
      classesLabel="Run batch"
    />
  );
}
