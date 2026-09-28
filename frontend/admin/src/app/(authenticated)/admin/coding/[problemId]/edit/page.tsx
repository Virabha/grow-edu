"use client";

import Link from "next/link";
import { use, useState } from "react";
import { PageLayout } from "@/components/layout/page-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import { useProblem } from "@/features/coding/hooks/use-coding";
import { useAuthStore } from "@/lib/store/auth-store";
import { DetailsSection } from "@/features/coding/components/details-section";
import { BlocksSection } from "@/features/coding/components/blocks-section";
import { AssertionsSection } from "@/features/coding/components/assertions-section";
import { TestCasesSection } from "@/features/coding/components/test-cases-section";
import { LanguagesSection } from "@/features/coding/components/languages-section";
import { EditorialSection } from "@/features/coding/components/editorial-section";
import { PublishSection } from "@/features/coding/components/publish-section";
import type { ProblemStatus } from "@/features/coding/types";

const STATUS_TONE: Record<ProblemStatus, string> = {
  DRAFT: "bg-zinc-500",
  VALIDATED: "bg-amber-500",
  PUBLISHED: "bg-emerald-600",
};

function EditorSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <Skeleton className="h-12 w-full rounded-md" />
      <Skeleton className="h-64 w-full rounded-md" />
    </div>
  );
}

export default function EditCodingProblemPage({
  params,
}: {
  params: Promise<{ problemId: string }>;
}) {
  const { problemId } = use(params);
  const { data: problem, isLoading } = useProblem(problemId);
  const { user } = useAuthStore();
  const [tab, setTab] = useState("details");

  const backButton = (
    <Button variant="outline" size="sm" asChild className="h-9 gap-1.5">
      <Link href="/admin/coding">
        <ArrowLeft className="size-3.5" />
        All problems
      </Link>
    </Button>
  );

  if (isLoading) {
    return (
      <PageLayout
        header="Loading…"
        description="Edit problem details, statement, test cases, and publish settings."
        actions={backButton}
      >
        <EditorSkeleton />
      </PageLayout>
    );
  }

  if (!problem) {
    return (
      <PageLayout
        header="Problem not found"
        actions={backButton}
      >
        <p className="text-sm text-muted-foreground">
          This problem does not exist or you do not have access to it.
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      header={problem.title}
      description="Edit problem details, statement, test cases, and publish settings."
      actions={
        <div className="flex items-center gap-2">
          <Badge className={STATUS_TONE[problem.status]}>{problem.status}</Badge>
          {backButton}
        </div>
      }
    >
      <div className="mx-auto w-full max-w-3xl">
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <Tabs id="admin-coding-edit" value={tab} onValueChange={setTab} className="w-full">
            <div className="border-b border-border px-4 pt-3 sm:px-5">
              <TabsList className="h-auto">
                <TabsTrigger value="details" className="h-9">
                  Details
                </TabsTrigger>
                <TabsTrigger value="statement" className="h-9">
                  Statement
                </TabsTrigger>
                <TabsTrigger value="constraints" className="h-9">
                  Constraints
                </TabsTrigger>
                <TabsTrigger value="assertions" className="h-9">
                  Assertions
                </TabsTrigger>
                <TabsTrigger value="cases" className="h-9">
                  Test cases
                </TabsTrigger>
                <TabsTrigger value="languages" className="h-9">
                  Languages
                </TabsTrigger>
                <TabsTrigger value="editorial" className="h-9">
                  Editorial
                </TabsTrigger>
                <TabsTrigger value="publish" className="h-9">
                  Publish
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-4 sm:p-5">
              {(() => {
                const isOwner =
                  user?.role === "PLATFORM_ADMIN" || user?.id === problem.createdBy;
                const readOnly = !isOwner;
                return (
                  <>
                    <TabsContent value="details" className="mt-0">
                      <DetailsSection problem={problem} readOnly={readOnly} />
                    </TabsContent>

                    <TabsContent value="statement" className="mt-0">
                      <BlocksSection
                        problem={problem}
                        field="statement"
                        label="Statement"
                        placeholder="What the learner has to build or work out, with any worked examples."
                        requireNonEmpty
                        readOnly={readOnly}
                      />
                    </TabsContent>

                    <TabsContent value="constraints" className="mt-0">
                      <BlocksSection
                        problem={problem}
                        field="constraints"
                        label="Constraints"
                        placeholder="Input ranges, time and memory limits, and anything the solution may not use."
                        readOnly={readOnly}
                      />
                    </TabsContent>

                    <TabsContent value="assertions" className="mt-0">
                      <AssertionsSection problem={problem} readOnly={readOnly} />
                    </TabsContent>

                    <TabsContent value="cases" className="mt-0">
                      <TestCasesSection problem={problem} readOnly={readOnly} />
                    </TabsContent>

                    <TabsContent value="languages" className="mt-0">
                      <LanguagesSection problem={problem} readOnly={readOnly} />
                    </TabsContent>

                    <TabsContent value="editorial" className="mt-0">
                      <EditorialSection problem={problem} readOnly={readOnly} />
                    </TabsContent>

                    <TabsContent value="publish" className="mt-0">
                      <PublishSection problem={problem} readOnly={readOnly} />
                    </TabsContent>
                  </>
                );
              })()}
            </div>
          </Tabs>
        </div>
      </div>
    </PageLayout>
  );
}
