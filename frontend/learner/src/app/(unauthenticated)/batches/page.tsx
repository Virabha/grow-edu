import { Suspense } from "react";

import { landingMetadata } from "@/lib/landing-meta";
import { getPageChrome } from "@/lib/public-content";
import { BatchesSkeleton, BatchesView } from "@/features/batches/components/batches-view";

export async function generateMetadata() {
  const chrome = await getPageChrome();
  return landingMetadata({
    title: chrome.batchesTitle || "Batches",
    description:
      chrome.batchesSubtitle ||
      "Live classes, recordings, and practice in one cohort.",
  });
}

export default async function BatchesCatalogPage() {
  const chrome = await getPageChrome();
  return (
    <Suspense fallback={<BatchesSkeleton />}>
      <BatchesView chrome={chrome} />
    </Suspense>
  );
}
