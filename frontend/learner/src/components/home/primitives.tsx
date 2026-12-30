import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { CmsTitle } from "@/components/landing/cms-title";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import { HomeVideo } from "./home-video";
import { QuietImage } from "./quiet-image";

export type HomeTone = "paper" | "tint" | "ink";

const toneClass: Record<HomeTone, string> = {
  paper: "bg-background text-foreground",
  tint: "bg-(--h-tint) text-foreground",
  ink: "bg-(--h-ink) text-(--h-on-ink)",
};

const OPTIMIZED_HOSTS = [
  ".b-cdn.net",
  ".bunny.net",
  ".amazonaws.com",
  "storage.bunnycdn.com",
  "images.unsplash.com",
];

export function canOptimize(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const { protocol, hostname } = new URL(src);
    if (protocol !== "https:") return false;
    return OPTIMIZED_HOSTS.some((host) =>
      host.startsWith(".") ? hostname.endsWith(host) : hostname === host || hostname.endsWith(`.${host}`),
    );
  } catch {
    return false;
  }
}

export function isExternalHref(href: string): boolean {
  return /^(https?:)?\/\//i.test(href) || /^(mailto|tel):/i.test(href);
}

export function HomeSection({
  tone = "paper",
  labelledBy,
  label,
  className,
  children,
}: {
  tone?: HomeTone;
  labelledBy?: string;
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(toneClass[tone], "py-14 md:py-24", className)}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
    >
      <div className={catalogContainerClass}>{children}</div>
    </section>
  );
}

export function HomeHeading({
  id,
  copy,
  tone = "paper",
  actions = true,
  className,
}: {
  id: string;
  copy: SectionCopy;
  tone?: HomeTone;
  actions?: boolean;
  className?: string;
}) {
  const ink = tone === "ink";
  const hasActions = actions && hasCopyActions(copy);
  if (!copy.kicker && !copy.title && !copy.description && !hasActions) return null;

  return (
    <header className={cn("mb-10 border-t pt-5 md:mb-14", ink ? "border-(--h-ink-line)" : "border-(--h-line)", className)}>
      <p className={cn("h-mono", ink ? "text-(--h-on-ink-muted)" : "text-muted-foreground")}>
        <span className={cn("h-index", ink ? "text-(--h-accent)" : "text-primary")} aria-hidden />
        {copy.kicker ? <span> / {copy.kicker}</span> : null}
      </p>
      {copy.title ? (
        <h2 id={id} className="h-display mt-5 max-w-4xl text-4xl sm:text-5xl lg:text-6xl">
          <CmsTitle html={copy.title} />
        </h2>
      ) : null}
      {copy.description ? (
        <p
          className={cn(
            "mt-4 max-w-2xl text-base leading-relaxed md:text-lg",
            ink ? "text-(--h-on-ink-muted)" : "text-muted-foreground",
          )}
        >
          {copy.description}
        </p>
      ) : null}
      {hasActions ? <HomeActions copy={copy} tone={tone} className="mt-7" /> : null}
    </header>
  );
}

export function hasCopyActions(copy: SectionCopy): boolean {
  return Boolean(
    (copy.actionLabel && copy.actionHref) ||
      (extraStr(copy, "secondaryLabel") && extraStr(copy, "secondaryHref")),
  );
}

export function HomeActions({
  copy,
  tone = "paper",
  className,
}: {
  copy: SectionCopy;
  tone?: HomeTone;
  className?: string;
}) {
  const secondaryLabel = extraStr(copy, "secondaryLabel");
  const secondaryHref = extraStr(copy, "secondaryHref");
  if (!hasCopyActions(copy)) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {copy.actionLabel && copy.actionHref ? (
        <HomeButton href={copy.actionHref} tone={tone}>
          {copy.actionLabel}
        </HomeButton>
      ) : null}
      {secondaryLabel && secondaryHref ? (
        <HomeButton href={secondaryHref} tone={tone} variant="outline">
          {secondaryLabel}
        </HomeButton>
      ) : null}
    </div>
  );
}

export function HomeButton({
  href,
  tone = "paper",
  variant = "solid",
  className,
  children,
}: {
  href: string;
  tone?: HomeTone;
  variant?: "solid" | "outline";
  className?: string;
  children: React.ReactNode;
}) {
  const ink = tone === "ink";
  const classes = cn(
    "group inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none",
    variant === "solid" &&
      (ink
        ? "bg-(--h-accent) text-(--h-ink) hover:bg-(--h-on-ink) focus-visible:ring-(--h-accent) focus-visible:ring-offset-(--h-ink)"
        : "bg-primary text-primary-foreground hover:bg-foreground hover:text-background focus-visible:ring-primary focus-visible:ring-offset-background"),
    variant === "outline" &&
      (ink
        ? "border border-(--h-ink-line) text-(--h-on-ink) hover:border-(--h-on-ink) focus-visible:ring-(--h-on-ink) focus-visible:ring-offset-(--h-ink)"
        : "border border-foreground/25 text-foreground hover:border-foreground focus-visible:ring-primary focus-visible:ring-offset-background"),
    className,
  );
  const content = (
    <>
      {children}
      <ArrowUpRight
        className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
        aria-hidden
      />
    </>
  );
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}

export function HomeImage({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <QuietImage
      src={src}
      alt={alt}
      sizes={sizes}
      priority={priority}
      optimized={canOptimize(src)}
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
  );
}

export function HomeMedia({
  image,
  video,
  alt,
  sizes,
  priority,
  className,
}: {
  image: string;
  video: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!image && !video) return null;
  return (
    <>
      {image ? (
        <HomeImage src={image} alt={alt} sizes={sizes} priority={priority} className={className} />
      ) : null}
      {video ? <HomeVideo src={video} label={alt} hasPoster={Boolean(image)} className={className} /> : null}
    </>
  );
}

export function copyMedia(copy: SectionCopy): { image: string; video: string; alt: string } {
  return {
    image: extraStr(copy, "imageUrl"),
    video: extraStr(copy, "videoUrl"),
    alt: extraStr(copy, "mediaAlt"),
  };
}
