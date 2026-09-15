"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { BackLink } from "@/components/layout/back-link";
import { FaqsSection } from "@/features/landing-hub/faqs-section";

export default function AdminFaqsPage() {
  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="FAQs"
      description="Questions answered on the learner site."
      back={<BackLink href="/admin/landing">Landing</BackLink>}
    >
      <FaqsSection fillHeight />
    </PageLayout>
  );
}
