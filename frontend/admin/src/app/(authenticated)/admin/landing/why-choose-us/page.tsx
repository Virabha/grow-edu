"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { BackLink } from "@/components/layout/back-link";
import { WhyChooseSection } from "@/features/landing-hub/why-choose-section";

export default function AdminWhyChooseUsPage() {
  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Why choose us"
      description="Trust points on the landing page."
      back={<BackLink href="/admin/landing">Landing</BackLink>}
    >
      <WhyChooseSection fillHeight />
    </PageLayout>
  );
}
