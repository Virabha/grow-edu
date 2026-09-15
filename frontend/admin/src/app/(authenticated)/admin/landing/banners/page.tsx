"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { BackLink } from "@/components/layout/back-link";
import { BannersSection } from "@/features/landing-hub/banners-section";

export default function AdminBannersPage() {
  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      header="Banners"
      description="Hero banners and promos on the learner site."
      back={<BackLink href="/admin/landing">Landing</BackLink>}
    >
      <BannersSection fillHeight />
    </PageLayout>
  );
}
