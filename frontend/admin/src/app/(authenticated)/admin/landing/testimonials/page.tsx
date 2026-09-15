"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { BackLink } from "@/components/layout/back-link";
import { TestimonialsSection } from "@/features/landing-hub/testimonials-section";

export default function AdminTestimonialsPage() {
  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Testimonials"
      description="Learner quotes on the landing page."
      back={<BackLink href="/admin/landing">Landing</BackLink>}
    >
      <TestimonialsSection fillHeight />
    </PageLayout>
  );
}
