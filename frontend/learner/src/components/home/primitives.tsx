import Link from "next/link";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { CmsTitle } from "@/components/landing/cms-title";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import { HomeVideo } from "./home-video";
import { canOptimize, isExternalHref } from "./media-url";
import { QuietImage } from "./quiet-image";

export type HomeTone = "paper" | "tint" | "ink";

const toneClass: Record<HomeTone, string> = {
  paper: "bg-background text-foreground",
  tint: "bg-(--h-tint) text-foreground",
  ink: "bg-(--h-ink) text-(--h-on-ink)",
};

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
      className={cn(toneClass[tone], "py-10 md:py-16", className)}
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
    <header
      className={cn("mb-6 flex flex-col gap-5 md:mb-9 md:flex-row md:items-end md:justify-between", className)}
    >
      <div className="max-w-5xl">
        {copy.kicker ? (
          <p className={cn("mb-3 text-sm font-semibold", ink ? "text-(--h-accent)" : "text-primary")}>{copy.kicker}</p>
        ) : null}
        {copy.title ? (
          <h2 id={id} className="h-display h-poster h-title origin-left text-[clamp(2.75rem,7vw,6.75rem)]">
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
      </div>
      {hasActions ? <HomeActions copy={copy} tone={tone} className="shrink-0" /> : null}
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
    "inline-flex min-h-13 items-center justify-center rounded-[12px] px-6 text-[0.9375rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none",
    variant === "solid" &&
      (ink
        ? "bg-(--h-accent) text-(--h-night) hover:bg-white focus-visible:ring-white focus-visible:ring-offset-(--h-ink)"
        : "bg-(--h-button) text-(--h-on-button) hover:bg-(--h-blue) hover:text-(--h-on-ink) focus-visible:ring-primary focus-visible:ring-offset-background"),
    variant === "outline" &&
      (ink
        ? "border-2 border-white/60 text-white hover:border-white focus-visible:ring-white focus-visible:ring-offset-(--h-ink)"
        : "border-2 border-(--h-button-line) text-foreground hover:border-foreground focus-visible:ring-primary focus-visible:ring-offset-background"),
    className,
  );
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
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
