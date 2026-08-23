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
    <div className="space-y-4 max-w-2xl">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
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
  const [tab, setTab] = useState("details");

  const backButton = (
    <Button variant="ghost" size="sm" asChild className="gap-1.5">
      <Link href="/admin/coding">
        <ArrowLeft className="size-3.5" />
        Back
      </Link>
    </Button>
  );

  if (isLoading) {
    return (
      <PageLayout header="Loading…" subtitle="Coding" actions={backButton}>
        <EditorSkeleton />
      </PageLayout>
    );
  }

  if (!problem) {
    return (
      <PageLayout header="Problem not found" subtitle="Coding" actions={backButton}>
        <p className="text-sm text-muted-foreground">
          This problem does not exist or you do not have access to it.
        </p>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      header={problem.title}
      subtitle="Coding"
      actions={
        <div className="flex items-center gap-2">
          <Badge className={STATUS_TONE[problem.status]}>{problem.status}</Badge>
          {backButton}
        </div>
      }
    >
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="statement">Statement</TabsTrigger>
          <TabsTrigger value="constraints">Constraints</TabsTrigger>
          <TabsTrigger value="assertions">Assertions</TabsTrigger>
          <TabsTrigger value="cases">Test cases</TabsTrigger>
          <TabsTrigger value="languages">Languages</TabsTrigger>
          <TabsTrigger value="editorial">Editorial</TabsTrigger>
          <TabsTrigger value="publish">Publish</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4">
          <DetailsSection problem={problem} />
        </TabsContent>

        <TabsContent value="statement" className="mt-4">
          <BlocksSection
            problem={problem}
            field="statement"
            label="Statement"
            requireNonEmpty
          />
        </TabsContent>

        <TabsContent value="constraints" className="mt-4">
          <BlocksSection
            problem={problem}
            field="constraints"
            label="Constraints"
          />
        </TabsContent>

        <TabsContent value="assertions" className="mt-4">
          <AssertionsSection problem={problem} />
        </TabsContent>

        <TabsContent value="cases" className="mt-4">
          <TestCasesSection problem={problem} />
        </TabsContent>

        <TabsContent value="languages" className="mt-4">
          <LanguagesSection problem={problem} />
        </TabsContent>

        <TabsContent value="editorial" className="mt-4">
          <EditorialSection problem={problem} />
        </TabsContent>

        <TabsContent value="publish" className="mt-4">
          <PublishSection problem={problem} />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}
