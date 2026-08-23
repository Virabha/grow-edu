import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { SecureImage } from "@/components/ui/secure-image";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  catalogArrowClass,
  catalogCardClass,
  catalogCompactBodyClass,
  catalogGlassPillClass,
  catalogGoldEdgeClass,
  catalogGridClass,
  catalogMediaClass,
  catalogOverlayTitleClass,
} from "@/components/catalog/catalog-ui";

interface CatalogListingCardProps {
  href: string;
  title: string;
  thumbnail?: string | null;
  placeholderIcon?: LucideIcon;
  eyebrow?: string;
  description?: string | null;
  meta?: ReactNode;
  price?: ReactNode;
  footerLabel?: string;
  badges?: ReactNode;
  mediaOverlay?: ReactNode;
  showArrow?: boolean;
}

function MediaFallback({ icon: Icon }: { icon?: LucideIcon }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-foreground via-foreground/88 to-primary/45 transition-transform duration-500 group-hover:scale-110">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.22] mix-blend-overlay bg-[repeating-linear-gradient(-32deg,transparent_0,transparent_9px,oklch(1_0_0_/_0.16)_9px,oklch(1_0_0_/_0.16)_10px)]"
      />
      <div
        aria-hidden
        className="absolute -right-10 -top-12 size-40 rounded-full bg-primary/40 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -bottom-16 -left-8 size-44 rounded-full bg-primary/20 blur-3xl"
      />
      {Icon ? (
        <Icon
          className="absolute left-1/2 top-[42%] size-14 -translate-x-1/2 -translate-y-1/2 text-primary/45"
          strokeWidth={1.15}
        />
      ) : null}
    </div>
  );
}

export function CatalogListingCard({
  href,
  title,
  thumbnail,
  placeholderIcon: PlaceholderIcon,
  eyebrow,
  description,
  meta,
  price,
  footerLabel,
  badges,
  mediaOverlay,
  showArrow = true,
}: CatalogListingCardProps) {
  const hasFooter = Boolean(price || footerLabel || showArrow);

  return (
    <Link href={href} className={catalogCardClass}>
      <div className={catalogGoldEdgeClass} aria-hidden />
      <div className={catalogMediaClass}>
        {thumbnail ? (
          <SecureImage
            src={thumbnail}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <MediaFallback icon={PlaceholderIcon} />
        )}

        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-foreground/92 via-foreground/40 to-foreground/15 transition-colors duration-300 group-hover:from-foreground/96"
        />

        {mediaOverlay}

        {eyebrow || badges ? (
          <div className="absolute inset-x-3 top-3 z-[1] flex items-start gap-2">
            {eyebrow ? (
              <span className={catalogGlassPillClass}>{eyebrow}</span>
            ) : null}
            {badges ? (
              <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
                {badges}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 z-[1] p-3.5 sm:p-4">
          <h3 className={catalogOverlayTitleClass}>{title}</h3>
          {meta ? <div className="mt-1.5 min-w-0">{meta}</div> : null}
        </div>
      </div>

      {description || hasFooter ? (
        <div className={catalogCompactBodyClass}>
          {description ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
          {hasFooter ? (
            <div
              className={cn(
                "flex items-end justify-between gap-2",
                description ? "mt-auto pt-1" : "mt-auto",
              )}
            >
              {footerLabel ? (
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors group-hover:text-primary">
                  {footerLabel}
                </span>
              ) : (
                <div className="min-w-0">{price}</div>
              )}
              {showArrow ? (
                <span className={catalogArrowClass}>
                  <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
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
      <span className="font-display text-base font-medium text-primary sm:text-lg">
        Free
      </span>
    );
  }

  return (
    <div className="leading-none">
      <span className="font-display text-base font-medium text-foreground sm:text-lg">
        {currency} {price.toFixed(0)}
      </span>
      {compareAtPrice && compareAtPrice > price ? (
        <span className="ml-1.5 text-sm text-muted-foreground line-through">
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
    <span className="rounded-full bg-foreground/90 px-2.5 py-0.5 text-[11px] font-semibold text-background backdrop-blur-md">
      −{percent}%
    </span>
  );
}

export function CatalogStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide backdrop-blur-md",
        status === "ONGOING" && "bg-emerald-500/95 text-white",
        status === "UPCOMING" && "bg-amber-500/95 text-white",
        (status === "COMPLETED" || status === "ARCHIVED") &&
          "bg-zinc-500/95 text-white",
      )}
    >
      {status}
    </span>
  );
}

export function CatalogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="flex items-center justify-between px-3.5 py-3">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="size-8 rounded-full" />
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
