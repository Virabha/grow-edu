import Link from "next/link";
import { getWhyChooseUs, getHomeSections } from "@/lib/public-content";
import { extraStr, homeCopy } from "@/lib/home-copy";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { landingSectionClass } from "./landing-section";
import { LandingZigzag } from "./landing-zigzag";
import { WhyFeatures } from "./why-features";

export async function WhyGrotutor() {
  const [features, sections] = await Promise.all([
    getWhyChooseUs(),
    getHomeSections(),
  ]);
  if (features.length === 0) return null;
  const copy = homeCopy(sections, "why");
  const aboutHref = extraStr(copy, "actionHref") || copy.actionHref || "";
  const aboutLabel = extraStr(copy, "actionLabel") || copy.actionLabel || "";
  const title = copy.title;
  const description = copy.description;

  return (
    <section
      className={landingSectionClass}
      aria-labelledby={title ? "why-heading" : undefined}
    >
      <div className={catalogContainerClass}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-primary/10">
            <img
              src={extraStr(copy, "imageUrl") || "/images/landing/classroom-1.jpg"}
              alt=""
              className="absolute inset-0 size-full object-cover"
            />
          </div>
          <div>
            <LandingZigzag />
            {copy.kicker ? (
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
                {copy.kicker}
              </p>
            ) : null}
            {title ? (
              <h2
                id="why-heading"
                className="text-2xl font-bold leading-tight text-foreground sm:text-3xl md:text-4xl"
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </p>
            ) : null}
            {aboutHref && aboutLabel ? (
              <Link
                href={aboutHref}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-wider text-primary-foreground hover:opacity-90"
              >
                {aboutLabel}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="mt-14">
          <WhyFeatures items={features} />
        </div>
      </div>
    </section>
  );
}
