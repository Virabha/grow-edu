"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { A11y, Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { SecureImage } from "@/components/ui/secure-image";
import { CatalogPrice } from "@/components/catalog/catalog-listing-card";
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

const levelColors: Record<string, string> = {
  BEGINNER: "bg-emerald-100 text-emerald-700",
  INTERMEDIATE: "bg-amber-100 text-amber-700",
  ADVANCED: "bg-red-100 text-red-700",
  ALL_LEVELS: "bg-slate-100 text-slate-700",
};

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
    id: course.batchId,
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
  const level = item.eyebrow?.toUpperCase().replace(" ", "_") ?? "";
  return (
    <Link
      href={item.href}
      className="group block h-full overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:border-primary/30 hover:shadow-lg"
    >
      <div className={cn("relative flex items-center justify-center overflow-hidden bg-muted", compact ? "h-28" : "h-40")}>
        {item.thumbnail ? (
          <SecureImage
            src={item.thumbnail}
            alt=""
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <BookOpen className="size-10 text-muted-foreground/40" />
        )}
        {item.eyebrow ? (
          <span className={cn("absolute top-3 right-3 rounded-full px-2 py-0.5 text-[10px] font-semibold", levelColors[level] ?? "bg-slate-100 text-slate-700")}>
            {item.eyebrow}
          </span>
        ) : null}
      </div>
      <div className={cn(compact ? "p-3" : "p-4")}>
        <h3 className="line-clamp-2 text-sm font-bold text-foreground group-hover:text-primary">{item.title}</h3>
        {item.instructor ? <p className="mt-1 truncate text-xs text-muted-foreground">{item.instructor}</p> : null}
        {typeof item.price === "number" && item.currency ? (
          <div className="mt-3">
            <CatalogPrice price={item.price} currency={item.currency} compareAtPrice={item.compareAtPrice} />
          </div>
        ) : null}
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
        <SwiperSlide key={item.id} className="h-auto">
          <CourseShowcaseCard item={item} compact={compact} />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
