import { notFound } from "next/navigation";
import { getPublicJson } from "@/lib/public-http";
import { CourseDetailClient } from "./course-detail-client";

async function fetchBatchExists(slug: string): Promise<boolean> {
  const result = await getPublicJson<{ batchId: string } | null>(
    `/batches/${slug}`,
    null,
  );
  return result !== null;
}

export default async function CourseDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const exists = await fetchBatchExists(slug);
  if (!exists) {
    notFound();
  }
  return <CourseDetailClient slug={slug} />;
}
