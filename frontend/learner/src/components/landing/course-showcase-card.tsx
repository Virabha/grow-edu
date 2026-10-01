"use client";

import Link from "next/link";
import { A11y, Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { catalogDiscountPercent } from "@/components/catalog/catalog-listing-card";
import { SecureImage } from "@/components/ui/secure-image";
import type { Batch } from "@/lib/api/services/batches";
import type { FeaturedCourse } from "@/lib/home-copy";
import { cn } from "@/lib/utils";

export type ShowcaseItem = {
  id: string;
  href: string;
  title: string;
  thumbnail: string | null;
  eyebrow?: string;
  instructor?: string | null;
  price?: number;
  currency?: string;
  compareAtPrice?: number | null;
  categoryId?: string | null;
};

const covers = [
  "bg-[linear-gradient(135deg,#1e3a8a,#2563eb)]",
  "bg-[linear-gradient(135deg,#4c1d95,#7c3aed)]",
  "bg-[linear-gradient(135deg,#0f172a,#0e7490)]",
  "bg-[linear-gradient(135deg,#1d4ed8,#6366f1)]",
];

function coverClass(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash + id.charCodeAt(i)) % covers.length;
  return covers[hash] ?? covers[0];
}

function money(currency: string, amount: number) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount)}`;
  }
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function hrefFor(slug: string, deliveryMode?: string) {
  return deliveryMode === "RECORDED" ? `/courses/${slug}` : `/batches/${slug}`;
}

function instructorName(course: Pick<Batch, "teachers">) {
  const lead = course.teachers?.[0];
  if (!lead) return null;
  const name = [lead.firstName, lead.lastName].filter(Boolean).join(" ");
  return name || null;
}

export function showcaseFromBatch(course: Batch): ShowcaseItem {
  return {
    id: course.slug,
    href: hrefFor(course.slug, course.deliveryMode),
    title: course.title,
    thumbnail: course.thumbnail,
    eyebrow: course.level?.replaceAll("_", " "),
    instructor: instructorName(course),
    price: course.price,
    currency: course.currency,
    compareAtPrice: course.compareAtPrice,
    categoryId: course.categoryId,
  };
}

export function showcaseFromPick(item: FeaturedCourse, loaded?: Batch | null): ShowcaseItem {
  if (loaded) return showcaseFromBatch(loaded);
  return {
    id: item.batchId,
    href: hrefFor(item.slug, item.deliveryMode),
    title: item.title,
    thumbnail: item.thumbnail,
    categoryId: item.categoryId,
  };
}

export function CourseShowcaseCard({
  item,
  compact,
}: {
  item: ShowcaseItem;
  compact?: boolean;
}) {
  const price = typeof item.price === "number" ? item.price : null;
  const currency = item.currency ?? null;
  const discount =
    price !== null ? catalogDiscountPercent(price, item.compareAtPrice) : null;
  return (
    <Link
      href={item.href}
      className={cn(
        "group relative flex w-full flex-col justify-end overflow-hidden rounded-2xl shadow-sm ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        compact ? "h-44" : "h-52",
        coverClass(item.id),
      )}
    >
      {item.thumbnail ? (
        <SecureImage
          src={item.thumbnail}
          alt=""
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(255,255,255,0.35),transparent_42%)]" />
      )}
      {item.eyebrow ? (
        <span className="absolute top-3 left-3 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
          {item.eyebrow}
        </span>
      ) : null}
      {discount ? (
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-primary backdrop-blur-sm">
          {discount}% off
        </span>
      ) : null}
      <div className="relative m-2 rounded-xl border border-white/30 bg-white/20 px-2.5 py-2 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-md">
        <h3 className="line-clamp-2 min-h-8 text-[13px] font-semibold leading-4">
          {item.title}
        </h3>
        <div className="mt-1.5 flex h-4 items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-1 text-[11px] text-white/80">
            {item.instructor ? (
              <>
                <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-white/25 text-[7px] font-semibold">
                  {initials(item.instructor)}
                </span>
                <span className="truncate">{item.instructor}</span>
              </>
            ) : null}
          </p>
          {price !== null && currency ? (
            <p className="shrink-0 text-xs font-semibold leading-none">
              {money(currency, price)}
              {item.compareAtPrice && item.compareAtPrice > price ? (
                <span className="ml-1 text-[10px] font-normal text-white/70 line-through">
                  {money(currency, item.compareAtPrice)}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function CourseShowcaseRail({
  items,
  compact,
}: {
  items: ShowcaseItem[];
  compact?: boolean;
}) {
  const multiple = items.length > 1;
  return (
    <Swiper
      className="w-full"
      modules={[A11y, Autoplay, Navigation]}
      slidesPerView={1}
      spaceBetween={16}
      watchOverflow
      loop={items.length > 3}
      breakpoints={{
        640: { slidesPerView: 2, spaceBetween: 16 },
        1024: { slidesPerView: 3, spaceBetween: 16 },
      }}
      autoplay={multiple ? { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
    >
      {items.map((item) => (
        <SwiperSlide key={item.id} className="!flex !h-auto">
          <CourseShowcaseCard item={item} compact={compact} />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
