"use client";
import { PageLayout } from "@/components/layout/page-layout";
import { Card, CardContent } from "@/components/ui/card";
import { BackButton } from "@/components/ui/back-button";
import { AboutSettingsForm } from "@/features/cms/components/about-settings-form";

export default function AdminAboutPage() {
  return (
    <PageLayout
      header="About"
      description="About page content for the public site."
      actions={
        <BackButton
          href="/admin/landing"
          label="Landing"
          className="h-9 gap-1.5"
        />
      }
    >
      <Card className="rounded-2xl border-border bg-card">
        <CardContent className="pt-5">
          <AboutSettingsForm />
        </CardContent>
      </Card>
    </PageLayout>
  );
}
