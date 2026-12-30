"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { catalogGridClass } from "@/components/catalog/catalog-ui";
import { CourseCover } from "@/components/home/course-cover";

interface CatalogListingCardProps {
  href: string;
  title: string;
  thumbnail?: string | null;
  eyebrow?: string;
  description?: string | null;
  meta?: ReactNode;
  price?: ReactNode;
  footerLabel?: string;
  badges?: ReactNode;
}

export function CatalogListingCard({
  href,
  title,
  thumbnail,
  eyebrow,
  description,
  meta,
  price,
  footerLabel,
  badges,
}: CatalogListingCardProps) {
  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-border bg-card outline-none transition-transform duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <CourseCover
        title={title}
        image={thumbnail}
        sizes="(min-width: 1024px) 25vw, 50vw"
        className="aspect-[5/4] w-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:p-4">
        {eyebrow || badges ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {badges}
            {eyebrow ? <span className="max-w-full truncate text-xs font-medium text-muted-foreground">{eyebrow}</span> : null}
          </div>
        ) : null}
        <h3 className="line-clamp-3 text-[0.9375rem] leading-snug font-semibold text-foreground sm:text-base">{title}</h3>
        {meta ? <div className="min-w-0">{meta}</div> : null}
        {description ? <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p> : null}
        {footerLabel ? (
          <span className="mt-auto pt-1 text-sm font-semibold text-primary">{footerLabel}</span>
        ) : price ? (
          <div className="mt-auto min-w-0 pt-1">{price}</div>
        ) : null}
      </div>
    </Link>
  );
}

export function CatalogPrice({
  price,
  currency,
  compareAtPrice,
}: {
  price: number;
  currency: string;
  compareAtPrice?: number | null;
}) {
  if (price === 0) {
    return (
      <span className="text-base font-bold text-primary">Free</span>
    );
  }

  return (
    <div className="leading-none">
      <span className="text-base font-bold text-foreground">
        {currency} {price.toFixed(0)}
      </span>
      {compareAtPrice && compareAtPrice > price ? (
        <span className="ml-1.5 text-xs text-muted-foreground line-through">
          {currency} {compareAtPrice.toFixed(0)}
        </span>
      ) : null}
    </div>
  );
}

export function catalogDiscountPercent(
  price: number,
  compareAt?: number | null,
): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function CatalogDiscountBadge({ percent }: { percent: number }) {
  return (
    <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
      −{percent}%
    </span>
  );
}

export function CatalogStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold first-letter:uppercase",
        status === "ONGOING" && "bg-primary text-primary-foreground",
        status === "UPCOMING" && "bg-(--h-accent) text-(--h-night)",
        (status === "COMPLETED" || status === "ARCHIVED") &&
          "bg-muted text-muted-foreground",
      )}
    >
      {status.toLowerCase()}
    </span>
  );
}

export function CatalogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[18px] border border-border bg-card">
      <Skeleton className="aspect-[5/4] w-full rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
  );
}

export function CatalogCardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={catalogGridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <CatalogCardSkeleton key={i} />
      ))}
    </div>
  );
}
