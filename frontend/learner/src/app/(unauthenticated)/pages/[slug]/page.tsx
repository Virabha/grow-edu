import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { RichDocumentView } from "@/components/rich-document-view";
import { PAGES_TAG } from "@/lib/public-content";
import type { RichNode } from "@/lib/rich-document";

/** Rich body authored in the page builder, when the block has one. */
function richBody(config: Record<string, unknown>): RichNode[] | null {
  const value = config.bodyRich;
  return Array.isArray(value) && value.length > 0 ? (value as RichNode[]) : null;
}

function RichBody({ config }: { config: Record<string, unknown> }) {
  const body = richBody(config);
  if (!body) return null;
  return <RichDocumentView value={body} />;
}

type PageBlock = {
  kind: string;
  displayOrder: number;
  visible: boolean;
  config: Record<string, unknown>;
};

type PublicPage = {
  id: string;
  slug: string;
  title: string;
  status: string;
  blocks: PageBlock[];
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
  structuredData: Record<string, unknown> | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

async function fetchPage(slug: string): Promise<PublicPage | null> {
  const base = (
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
  ).replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/pages/public/${slug}`, {
      next: { tags: [PAGES_TAG], revalidate: 300 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<PublicPage>;
  } catch {
    return null;
  }
}

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPage(slug);
  if (page === null) return {};

  return {
    title: page.metaTitle ?? page.title,
    description: page.metaDescription ?? undefined,
    alternates: page.canonicalUrl ? { canonical: page.canonicalUrl } : undefined,
    openGraph: {
      title: page.metaTitle ?? page.title,
      description: page.metaDescription ?? undefined,
      images: page.ogImageUrl ? [{ url: page.ogImageUrl }] : undefined,
    },
  };
}

function str(config: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = config[key];
    if (typeof v === "string" && v.length > 0) return v;
  }
  return "";
}

function rows(
  config: Record<string, unknown>,
  ...keys: string[]
): Record<string, unknown>[] {
  for (const key of keys) {
    const v = config[key];
    if (Array.isArray(v)) {
      return v.filter(
        (item): item is Record<string, unknown> =>
          typeof item === "object" && item !== null && !Array.isArray(item),
      );
    }
  }
  return [];
}

function HeroBlock({ config }: { config: Record<string, unknown> }) {
  const headline = str(config, "headline", "title");
  const subtitle = str(config, "subtitle", "subheadline", "description");
  const ctaLabel = str(config, "ctaLabel", "ctaText", "buttonLabel");
  const ctaUrl = str(config, "ctaUrl", "ctaHref", "href");

  return (
    <section className="bg-[var(--canvas-deep)] text-[oklch(0.96_0.008_75)] py-20 md:py-28">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
        {headline && (
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            {headline}
          </h1>
        )}
        {subtitle && (
          <p className="mt-6 text-lg leading-relaxed text-[oklch(0.8_0.01_70)] max-w-2xl mx-auto">
            {subtitle}
          </p>
        )}
        {ctaLabel && ctaUrl && (
          <div className="mt-8">
            <a
              href={ctaUrl}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              {ctaLabel}
            </a>
          </div>
        )}
        <RichBody config={config} />
      </div>
    </section>
  );
}

function FeaturesBlock({ config }: { config: Record<string, unknown> }) {
  const title = str(config, "title");
  const subtitle = str(config, "subtitle", "description");
  const featureItems = rows(config, "items", "features");

  return (
    <section className="py-14 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {(title || subtitle) && (
          <div className="text-center max-w-2xl mx-auto mb-10">
            {title && (
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {featureItems.length > 0 && (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featureItems.map((item, i) => {
              const featureTitle = str(item, "title", "name");
              const featureDesc = str(item, "description", "text", "body");
              return (
                <li
                  key={i}
                  className="rounded-2xl border border-border bg-card p-6 space-y-2"
                >
                  {featureTitle && (
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {featureTitle}
                    </h3>
                  )}
                  {featureDesc && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {featureDesc}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <RichBody config={config} />
      </div>
    </section>
  );
}

function TestimonialsBlock({ config }: { config: Record<string, unknown> }) {
  const title = str(config, "title");
  const testimonialItems = rows(config, "items", "testimonials");

  return (
    <section className="py-14 md:py-20 bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {title && (
          <h2 className="text-center font-display text-3xl font-semibold tracking-tight sm:text-4xl mb-10">
            {title}
          </h2>
        )}
        {testimonialItems.length > 0 && (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {testimonialItems.map((item, i) => {
              const quote = str(item, "quote", "text", "body");
              const name = str(item, "name", "author");
              const role = str(item, "role", "title", "position");
              return (
                <li
                  key={i}
                  className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4"
                >
                  {quote && (
                    <blockquote className="text-sm leading-relaxed text-foreground/80 italic flex-1">
                      &ldquo;{quote}&rdquo;
                    </blockquote>
                  )}
                  {name && (
                    <footer>
                      <p className="text-sm font-semibold text-foreground">
                        {name}
                      </p>
                      {role && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {role}
                        </p>
                      )}
                    </footer>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <RichBody config={config} />
      </div>
    </section>
  );
}

function PricingBlock({ config }: { config: Record<string, unknown> }) {
  const title = str(config, "title");
  const subtitle = str(config, "subtitle", "description");
  const planItems = rows(config, "plans", "items");

  return (
    <section className="py-14 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {(title || subtitle) && (
          <div className="text-center max-w-2xl mx-auto mb-10">
            {title && (
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {planItems.length > 0 && (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
            {planItems.map((plan, i) => {
              const planName = str(plan, "name", "title");
              const price = str(plan, "price");
              const period = str(plan, "period", "billing");
              const ctaLabel = str(plan, "ctaLabel", "ctaText", "buttonLabel");
              const ctaUrl = str(plan, "ctaUrl", "ctaHref", "href");
              const highlighted =
                plan["highlighted"] === true || plan["featured"] === true;
              const featureList = (() => {
                const v = plan["features"];
                if (!Array.isArray(v)) return [];
                return v.filter((f): f is string => typeof f === "string");
              })();

              return (
                <li
                  key={i}
                  className={`rounded-2xl border p-6 flex flex-col gap-4 ${
                    highlighted
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border bg-card"
                  }`}
                >
                  {planName && (
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {planName}
                    </h3>
                  )}
                  {price && (
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-3xl font-bold text-foreground">
                        {price}
                      </span>
                      {period && (
                        <span className="text-sm text-muted-foreground">
                          /{period}
                        </span>
                      )}
                    </div>
                  )}
                  {featureList.length > 0 && (
                    <ul className="space-y-2 flex-1">
                      {featureList.map((feature, fi) => (
                        <li
                          key={fi}
                          className="flex items-start gap-2 text-sm text-foreground/80"
                        >
                          <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary/10 text-[9px] font-bold text-primary">
                            ✓
                          </span>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  )}
                  {ctaLabel && ctaUrl && (
                    <a
                      href={ctaUrl}
                      className={`mt-auto inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90 ${
                        highlighted
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background text-foreground"
                      }`}
                    >
                      {ctaLabel}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <RichBody config={config} />
      </div>
    </section>
  );
}

function FaqBlock({ config }: { config: Record<string, unknown> }) {
  const title = str(config, "title");
  const faqItems = rows(config, "items", "faqs", "questions");

  return (
    <section className="py-14 md:py-20 bg-muted/30">
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {title && (
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl text-center mb-10">
            {title}
          </h2>
        )}
        {faqItems.length > 0 && (
          <dl className="space-y-4">
            {faqItems.map((faq, i) => {
              const question = str(faq, "question", "q");
              const answer = str(faq, "answer", "a", "text");
              if (!question && !answer) return null;
              return (
                <div
                  key={i}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  {question && (
                    <dt className="font-display text-base font-semibold text-foreground">
                      {question}
                    </dt>
                  )}
                  {answer && (
                    <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {answer}
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
        )}
        <RichBody config={config} />
      </div>
    </section>
  );
}

function CtaBlock({ config }: { config: Record<string, unknown> }) {
  const headline = str(config, "headline", "title");
  const description = str(config, "description", "subtitle", "text");
  const ctaLabel = str(config, "ctaLabel", "ctaText", "buttonLabel");
  const ctaUrl = str(config, "ctaUrl", "ctaHref", "href");

  return (
    <section className="py-14 md:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-primary/10 border border-primary/20 px-8 py-12 text-center max-w-3xl mx-auto space-y-4">
          {headline && (
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl text-foreground">
              {headline}
            </h2>
          )}
          {description && (
            <p className="text-base leading-relaxed text-muted-foreground max-w-xl mx-auto">
              {description}
            </p>
          )}
          {ctaLabel && ctaUrl && (
            <a
              href={ctaUrl}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              {ctaLabel}
            </a>
          )}
        </div>
        <RichBody config={config} />
      </div>
    </section>
  );
}

function TextBlock({ config }: { config: Record<string, unknown> }) {
  const title = str(config, "title");
  const content = str(config, "content", "text", "body");

  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-4">
        {title && (
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
        )}
        {content &&
          content.split("\n\n").map((para, i) => (
            <p key={i} className="text-base leading-relaxed text-foreground/80">
              {para}
            </p>
          ))}
      </div>
    </section>
  );
}

function ImageBlock({ config }: { config: Record<string, unknown> }) {
  const src = str(config, "src", "url", "imageUrl");
  const alt = str(config, "alt", "altText");
  const caption = str(config, "caption");

  if (!src) return null;

  return (
    <section className="py-8">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <figure className="overflow-hidden rounded-2xl border border-border">
          <div className="relative w-full aspect-video">
            <Image
              src={src}
              alt={alt}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
          {caption && (
            <figcaption className="px-4 py-3 text-center text-xs text-muted-foreground bg-muted/20">
              {caption}
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}

function UnknownBlock({ kind }: { kind: string }) {
  if (process.env.NODE_ENV !== "development") return null;
  return (
    <section className="py-4">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground font-mono">
          [Unknown block kind: {kind}]
        </div>
      </div>
    </section>
  );
}

function BlockRenderer({ block }: { block: PageBlock }) {
  switch (block.kind) {
    case "HERO":
      return <HeroBlock config={block.config} />;
    case "FEATURES":
      return <FeaturesBlock config={block.config} />;
    case "TESTIMONIALS":
      return <TestimonialsBlock config={block.config} />;
    case "PRICING":
      return <PricingBlock config={block.config} />;
    case "FAQ":
      return <FaqBlock config={block.config} />;
    case "CTA":
      return <CtaBlock config={block.config} />;
    case "TEXT":
      return <TextBlock config={block.config} />;
    case "IMAGE":
      return <ImageBlock config={block.config} />;
    default:
      return <UnknownBlock kind={block.kind} />;
  }
}

export default async function PublicPage({ params }: Props) {
  const { slug } = await params;
  const page = await fetchPage(slug);

  if (page === null) {
    notFound();
  }

  const visibleBlocks = (Array.isArray(page.blocks) ? [...page.blocks] : [])
    .filter((b) => b.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <main>
      {page.structuredData !== null && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(page.structuredData),
          }}
        />
      )}
      {visibleBlocks.map((block, index) => (
        <BlockRenderer
          key={`${block.kind}-${block.displayOrder}-${index}`}
          block={block}
        />
      ))}
    </main>
  );
}
