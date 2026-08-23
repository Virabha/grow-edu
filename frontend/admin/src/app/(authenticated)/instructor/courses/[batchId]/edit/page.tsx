"use client";

import { use } from "react";
import { CourseEditorPage } from "@/features/courses/components/course-editor-page";

export default function InstructorEditCoursePage(props: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(props.params);

  return (
    <CourseEditorPage
      batchId={batchId}
      backHref="/instructor/courses"
      backLabel="My courses"
      subtitle="Teaching"
    />
  );
}
