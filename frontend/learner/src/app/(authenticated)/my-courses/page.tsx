"use client";

import { useRouter } from "next/navigation";
import { BookOpen } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CatalogCardGridSkeleton,
  CatalogListingCard,
} from "@/components/catalog/catalog-listing-card";
import { catalogGridClass } from "@/components/catalog/catalog-ui";
import { useMyBatches } from "@/lib/hooks/use-batches";
import type { MyBatch } from "@/lib/api/services/batches";

export default function MyCoursesPage() {
  const router = useRouter();
  const { data: enrolments = [], isLoading } = useMyBatches();
  const courses = enrolments.filter((item) => item.deliveryMode === "RECORDED");

  return (
    <PageLayout
      subtitle="Library"
      header="My courses"
      description="Self-paced courses you have enrolled in. Pick up wherever you left off."
    >
      {isLoading ? (
        <CatalogCardGridSkeleton />
      ) : courses.length === 0 ? (
        <EmptyState
          title="You have not enrolled in any courses yet"
          description="Browse the catalog and start learning at your own pace."
          icon={<BookOpen />}
          action={{
            label: "Browse courses",
            onClick: () => router.push("/courses"),
          }}
        />
      ) : (
        <div className={catalogGridClass}>
          {courses.map((course) => (
            <MyCourseCard key={course.batchId} course={course} />
          ))}
        </div>
      )}
    </PageLayout>
  );
}

function MyCourseCard({ course }: { course: MyBatch }) {
  return (
    <CatalogListingCard
      tone="course"
      href={`/courses/${course.slug}/learn`}
      title={course.title}
      thumbnail={course.thumbnail}
      description={course.shortDescription}
      footerLabel="Continue learning"
    />
  );
}
