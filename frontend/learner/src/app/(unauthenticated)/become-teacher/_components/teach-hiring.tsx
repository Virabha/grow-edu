"use client";

import { MarketingStepGrid } from "@/components/landing/marketing-step-grid";

const steps = [
  "Tell us what you teach and where you have taught before",
  "A short conversation with the academic team",
  "A recorded demonstration lesson on a topic you choose",
  "Onboarding, then your first batch",
];

export function TeachHiring() {
  return (
    <MarketingStepGrid
      eyebrow="How we hire"
      title="From note to first batch"
      description="Four steps. No agencies. The academic team reviews every application."
      steps={steps}
    />
  );
}
