import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import {
  catalogGoldEdgeClass,
  catalogPortraitMediaClass,
} from "@/components/catalog/catalog-ui";

export function instructorInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface CatalogInstructorCardProps {
  href: string;
  name: string;
  specialty: string;
  avatarUrl?: string | null;
}

export function CatalogInstructorCard({
  href,
  name,
  specialty,
  avatarUrl,
}: CatalogInstructorCardProps) {
  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-xl border border-border/70 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_40px_-22px_rgba(28,25,23,0.22)]"
    >
      <div className={catalogGoldEdgeClass} aria-hidden />
      <div className={catalogPortraitMediaClass}>
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-110"
            sizes="(max-width: 1024px) 50vw, 25vw"
            unoptimized={avatarUrl.startsWith("http")}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-foreground via-foreground/90 to-primary/40">
            <span className="font-display text-2xl font-medium text-background/80 sm:text-3xl">
              {instructorInitials(name)}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/20 to-transparent transition-opacity duration-300 group-hover:from-foreground/90" />

        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display truncate text-base font-medium leading-tight text-white sm:text-[17px]">
                {name}
              </p>
              <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.16em] text-white/65">
                {specialty}
              </p>
            </div>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-background/90 text-foreground backdrop-blur-md transition-all group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
              <ArrowUpRight className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
