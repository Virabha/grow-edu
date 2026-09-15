"use client";

import { Suspense } from "react";
import { LandingHub } from "@/features/landing-hub/landing-hub";

export default function AdminLandingPage() {
  return (
    <Suspense>
      <LandingHub />
    </Suspense>
  );
}
