"use client";

import Link from "next/link";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { CreateProblemForm } from "@/features/coding/components/create-problem-form";

export default function NewCodingProblemPage() {
  return (
    <PageLayout
      header="New coding problem"
      description="Set up details and statement — add test cases and publish after creation."
      actions={
        <Button variant="outline" size="sm" asChild className="h-9 gap-1.5">
          <Link href="/admin/coding">
            <ArrowLeft className="size-3.5" />
            All problems
          </Link>
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-3xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <CreateProblemForm />
        </div>
      </div>
    </PageLayout>
  );
}
