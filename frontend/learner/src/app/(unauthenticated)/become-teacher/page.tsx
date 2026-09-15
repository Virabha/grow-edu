"use client";

import { useService } from "@/lib/hooks/use-cms";
import { TeachApply } from "@/features/become-teacher/components/teach-apply";
import { TeachBrief } from "@/features/become-teacher/components/teach-brief";
import { TeachHero } from "@/features/become-teacher/components/teach-hero";
import { TeachHiring } from "@/features/become-teacher/components/teach-hiring";

const SERVICE_SLUG = "become-teacher";

export default function BecomeTeacherPage() {
  const { data: service, isLoading } = useService(SERVICE_SLUG);

  return (
    <main className="bg-background">
      <TeachHero
        eyebrow="Teach with us"
        title={service?.title ?? "Become an instructor"}
        subtitle={
          service?.description ??
          "We are looking for teachers who can hold a cohort's attention for two hours and leave them able to solve the problem themselves."
        }
      />
      <TeachHiring />
      <TeachBrief />
      <TeachApply serviceId={service?.serviceId} isLoading={isLoading} />
    </main>
  );
}
