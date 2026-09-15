"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { ManualEnrollmentWorkspace } from "@/features/manual-enrollment/components/manual-enrollment-workspace";

export default function ManualEnrollmentPage() {
  return (
    <PageLayout
      header="Manual enrolment"
      description="Grant batch access without a purchase — for corporate seats, scholarships, or support fixes."
    >
      <ManualEnrollmentWorkspace />
    </PageLayout>
  );
}
