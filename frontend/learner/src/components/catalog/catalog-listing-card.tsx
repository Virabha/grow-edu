"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { SecureImage } from "@/components/ui/secure-image";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  catalogActionClass,
  catalogGridClass,
  catalogRailClass,
  catalogRowClass,
  catalogThumbClass,
  letterTileClass,
  pressClass,
  type CatalogTone,
} from "@/components/catalog/catalog-ui";
import { letterMark } from "@/components/catalog/letter-mark";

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
  showArrow?: boolean;
  tone?: CatalogTone;
}

function CardThumb({
  thumbnail,
  title,
}: {
  thumbnail?: string | null;
  title: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(thumbnail) && !failed;

  if (!showImage) {
    return <span className={letterTileClass}>{letterMark(title)}</span>;
  }

  return (
    <div className={catalogThumbClass}>
      <SecureImage
        src={thumbnail!}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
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
  showArrow = true,
  tone = "neutral",
}: CatalogListingCardProps) {
  return (
    <Link
      href={href}
      className={cn(catalogRowClass, catalogRailClass[tone], pressClass)}
    >
      <CardThumb thumbnail={thumbnail} title={title} />

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {eyebrow ? (
            <span className="max-w-[10rem] truncate font-mono text-[11px] font-medium text-muted-foreground">
              {eyebrow}
            </span>
          ) : null}
          {badges}
        </div>
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
          {title}
        </h3>
        {meta ? <div className="min-w-0">{meta}</div> : null}
        {description ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col items-end justify-center gap-0.5">
        {footerLabel ? (
          <span className="font-mono text-[11px] font-medium text-foreground">
            {footerLabel}
          </span>
        ) : price ? (
          <div className="min-w-0">{price}</div>
        ) : null}
        {showArrow ? <span className={catalogActionClass}>Open</span> : null}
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
      <span className="font-mono text-sm font-medium text-primary">Free</span>
    );
  }

  return (
    <div className="text-right leading-none">
      <span className="font-mono text-sm font-medium text-foreground">
        {currency} {price.toFixed(0)}
      </span>
      {compareAtPrice && compareAtPrice > price ? (
        <span className="ml-1.5 font-mono text-[11px] text-muted-foreground line-through">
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
    <span className="rounded-md bg-primary px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary-foreground">
      −{percent}%
    </span>
  );
}

export function CatalogStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide",
        status === "ONGOING" && "bg-primary text-primary-foreground",
        status === "UPCOMING" && "bg-amber-500 text-white dark:text-zinc-950",
        (status === "COMPLETED" || status === "ARCHIVED") &&
          "bg-muted text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}

export function CatalogCardSkeleton() {
  return (
    <div className={cn(catalogRowClass, catalogRailClass.neutral)}>
      <Skeleton className="size-10 rounded-md" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export function CatalogCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className={catalogGridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <CatalogCardSkeleton key={i} />
      ))}
    </div>
  );
}
