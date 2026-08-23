"use client";

import { useRouter } from "next/navigation";
import { BookOpen, PlayCircle } from "lucide-react";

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
      href={`/courses/${course.slug}/learn`}
      title={course.title}
      thumbnail={course.thumbnail}
      placeholderIcon={BookOpen}
      description={course.shortDescription}
      footerLabel="Continue learning"
      mediaOverlay={
        <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 opacity-0 transition-all duration-200 group-hover:bg-foreground/35 group-hover:opacity-100">
          <PlayCircle className="size-10 text-background" aria-hidden="true" />
        </span>
      }
    />
  );
}
