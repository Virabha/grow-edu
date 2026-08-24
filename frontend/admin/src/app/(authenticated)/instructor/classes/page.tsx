import { InstructorClassesPage } from "@/features/instructor/components/instructor-classes-page";

export default async function InstructorClassesRoute({
  searchParams,
}: {
  searchParams: Promise<{ batchId?: string }>;
}) {
  const { batchId } = await searchParams;
  return <InstructorClassesPage initialBatchId={batchId} />;
}
