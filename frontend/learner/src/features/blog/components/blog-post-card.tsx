"use client";

import Link from "next/link";
import { useState } from "react";

import {
  catalogMediaFrameClass,
  catalogOverlayMetaClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { SecureImage } from "@/components/ui/secure-image";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { BlogPostSummary } from "@/lib/blog";

export function blogPostMeta(post: BlogPostSummary) {
  return [
    post.authorName,
    post.publishedAt ? formatDate(post.publishedAt) : null,
    `${post.readMinutes} min read`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function BlogPostCard({ post }: { post: BlogPostSummary }) {
  const [failed, setFailed] = useState(false);
  const cover = post.coverImageUrl && !failed ? post.coverImageUrl : null;

  return (
    <Link
      href={`/blog/${post.slug}`}
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card outline-none transition-shadow hover:bg-muted/70 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/40",
        pressClass,
      )}
    >
      <div className={cn(catalogMediaFrameClass, "rounded-none border-0 border-b")}>
        {cover ? (
          <SecureImage
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="absolute inset-0 bg-[url('/images/landing/books.jpg')] bg-cover bg-center" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-3 py-3.5">
        {post.categoryName ? (
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary">
            {post.categoryName.trim()}
          </span>
        ) : null}
        <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-foreground">
          {post.title}
        </h3>
        <p className={catalogOverlayMetaClass}>{blogPostMeta(post)}</p>
        {post.excerpt ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
        ) : null}
      </div>
    </Link>
  );
}
