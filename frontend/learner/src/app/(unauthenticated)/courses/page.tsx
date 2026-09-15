import { Suspense } from "react";

import { landingMetadata } from "@/lib/landing-meta";
import { getPageChrome } from "@/lib/public-content";
import { CoursesSkeleton, CoursesView } from "@/features/courses/components/courses-view";

export async function generateMetadata() {
  const chrome = await getPageChrome();
  return landingMetadata({
    title: chrome.coursesTitle || "Courses",
    description:
      chrome.coursesSubtitle ||
      "Self-paced lectures, practice, and doubt support.",
  });
}

export default async function CoursesPage() {
  const chrome = await getPageChrome();
  return (
    <Suspense fallback={<CoursesSkeleton />}>
      <CoursesView chrome={chrome} />
    </Suspense>
  );
}
