"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Newspaper } from "lucide-react";

import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { catalogDarkOutlineClass } from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { formatDate } from "@/lib/format";

interface Post {
  title: string;
  categoryName: string;
  content: string;
  coverImage: string;
  authorName: string;
  readMinutes: number;
  publishedAt: string;
}

export default function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["blog", "post", slug],
    queryFn: () =>
      apiClient.get<Post>(`/blog/posts/public/${slug}`).then((r) => r.data),
  });

  if (isError || (!isLoading && !data)) {
    return (
      <main>
        <CatalogHero
          eyebrow="Writing"
          title="Article"
          subtitle="This piece may have been unpublished."
        />
        <section className="py-12 md:py-14">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <CatalogEmpty
              icon={<Newspaper className="size-5" />}
              title="We could not find that article"
              description="It may have been unpublished."
              action={
                <Button asChild variant="outline" size="sm" className="h-9 rounded-full">
                  <Link href="/blog">
                    <ArrowLeft className="mr-1 size-3.5" />
                    Back to the blog
                  </Link>
                </Button>
              }
            />
          </div>
        </section>
      </main>
    );
  }

  if (isLoading || !data) {
    return (
      <main>
        <div className="h-44 animate-pulse bg-foreground/10 md:h-52" />
        <section className="py-12 md:py-14">
          <div className="container mx-auto max-w-3xl space-y-3 px-4 sm:px-6">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-40 w-full" />
          </div>
        </section>
      </main>
    );
  }

  const cover = data.coverImage || "/images/landing/classroom-2.jpg";

  return (
    <main>
      <CatalogHero
        eyebrow={data.categoryName}
        title={data.title}
        subtitle={`${data.authorName} · ${formatDate(data.publishedAt)} · ${data.readMinutes} min read`}
        image={cover}
        actions={
          <Button
            asChild
            size="lg"
            variant="outline"
            className={catalogDarkOutlineClass}
          >
            <Link href="/blog">
              <ArrowLeft className="size-4" />
              All articles
            </Link>
          </Button>
        }
      />

      <article className="py-12 md:py-14">
        <div className="container mx-auto max-w-3xl space-y-4 px-4 sm:px-6 lg:px-8">
          {data.content.split("\n\n").map((paragraph, index) => (
            <p
              key={index}
              className="text-base leading-relaxed text-foreground/90"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </article>
    </main>
  );
}
