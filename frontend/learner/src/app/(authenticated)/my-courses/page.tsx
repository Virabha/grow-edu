"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, PlayCircle } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SecureImage } from "@/components/ui/secure-image";
import { useMyBatches } from "@/lib/hooks/use-batches";
import type { MyBatch } from "@/lib/api/services/batches";

export default function MyCoursesPage() {
  const router = useRouter();
  const { data: enrolments = [], isLoading } = useMyBatches();
  const courses = enrolments.filter((item) => item.deliveryMode === "RECORDED");

  return (
    <PageLayout
      header="My Courses"
      description="Self-paced courses you have enrolled in. Pick up wherever you left off."
    >
      {isLoading ? (
        <CardGridSkeleton />
      ) : courses.length === 0 ? (
        <EmptyState
          title="You have not enrolled in any courses yet"
          description="Browse the catalog and start learning at your own pace."
          icon={<BookOpen className="h-12 w-12" />}
          action={{ label: "Browse courses", onClick: () => router.push("/courses") }}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
    <Link
      href={`/courses/${course.slug}/learn`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div className="relative aspect-video overflow-hidden bg-muted">
        {course.thumbnail ? (
          <SecureImage
            src={course.thumbnail}
            alt={course.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen className="size-8 text-muted-foreground/30" aria-hidden="true" />
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 opacity-0 transition-all duration-200 group-hover:bg-foreground/35 group-hover:opacity-100">
          <PlayCircle className="size-9 text-background" aria-hidden="true" />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <h2 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-foreground">
          {course.title}
        </h2>
        {course.shortDescription && (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {course.shortDescription}
          </p>
        )}
        <span className="mt-auto pt-2 text-[11px] font-medium text-primary">
          Continue learning
        </span>
      </div>
    </Link>
  );
}

function CardGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
