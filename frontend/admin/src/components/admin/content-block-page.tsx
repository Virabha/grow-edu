"use client";

import { PageLayout } from "@/components/layout/page-layout";
import { BackLink } from "@/components/layout/back-link";
import { ContentBlockForm } from "@/components/admin/content-block-form";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export function ContentBlockPage({ blockKey }: { blockKey: string }) {
  const { data } = useQuery({
    queryKey: ["content-blocks", blockKey],
    queryFn: () =>
      apiClient
        .get<{ meta: { title: string; description: string } }>(
          `/content-blocks/${blockKey}`,
        )
        .then((r) => r.data),
  });

  return (
    <PageLayout
      header={data?.meta.title ?? "Content block"}
      description={data?.meta.description ?? ""}
      back={<BackLink href="/admin/landing">Landing</BackLink>}
    >
      <ContentBlockForm blockKey={blockKey} />
    </PageLayout>
  );
}
