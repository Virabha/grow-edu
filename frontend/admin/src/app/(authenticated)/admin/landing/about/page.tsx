"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Card, CardContent } from "@/components/ui/card";
import { BackLink } from "@/components/layout/back-link";
import { AboutSettingsForm } from "@/features/cms/components/about-settings-form";

export default function AdminAboutPage() {
  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="About"
      description="About page content for the public site."
      back={<BackLink href="/admin/landing?tab=about">Landing</BackLink>}
    >
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border-border bg-card">
        <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden pt-5">
          <AboutSettingsForm />
        </CardContent>
      </Card>
    </PageLayout>
  );
}
