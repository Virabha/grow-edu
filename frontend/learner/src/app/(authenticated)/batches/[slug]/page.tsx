import { Footer } from "@/components/landing/footer";
import { BatchDetailPage } from "@/features/batches/components/batch-detail-page";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BatchDetailPage slug={slug} footer={<Footer />} />;
}
