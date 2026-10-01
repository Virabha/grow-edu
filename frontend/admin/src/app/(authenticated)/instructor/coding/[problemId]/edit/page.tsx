"use client";

import { use } from "react";
import { EditProblemView } from "@/features/coding/components/edit-problem-view";

export default function InstructorEditCodingProblemPage({
  params,
}: {
  params: Promise<{ problemId: string }>;
}) {
  const { problemId } = use(params);
  return <EditProblemView problemId={problemId} basePath="/instructor/coding" />;
}
