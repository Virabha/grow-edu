"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface CourseLoadingProps {
  type?: "edit" | "analytics" | "view";
  title?: string;
}

const titleMap = {
  edit: "Loading course editor",
  analytics: "Loading analytics",
  view: "Loading course",
};

const subtitleMap = {
  edit: "Preparing the editor.",
  analytics: "Gathering metrics.",
  view: "Fetching course details.",
};

export function CourseLoading({ type = "view", title }: CourseLoadingProps) {
  return (
    <PageLayout
      header={title || titleMap[type]}
      description={subtitleMap[type]}
    >
      <div className="space-y-3">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader>
              <Skeleton className="h-4 w-28" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-4 w-28" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  );
}
