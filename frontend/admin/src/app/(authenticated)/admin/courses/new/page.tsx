import { NewCoursePage } from "@/features/courses/components/new-course-page";

export default async function NewCourseRoute({
  searchParams,
}: {
  searchParams: Promise<{ delivery?: string }>;
}) {
  const { delivery } = await searchParams;
  return <NewCoursePage delivery={delivery} />;
}
