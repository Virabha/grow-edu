"use client";

import { Suspense } from "react";
import { LandingStudio } from "@/features/landing-studio/landing-studio";

export default function AdminLandingPage() {
  return (
    <Suspense>
      <LandingStudio />
    </Suspense>
  );
}
