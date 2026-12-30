import type { HomeSectionProps } from "../home-data";
import { HomeSection } from "../primitives";
import { QuietImage } from "../quiet-image";

type Logo = { id: string; name: string; logoUrl: string; websiteUrl: string | null };

const MARQUEE_THRESHOLD = 6;

function LogoImage({ logo, decorative }: { logo: Logo; decorative: boolean }) {
  return (
    <QuietImage
      src={logo.logoUrl}
      alt={decorative ? "" : logo.name}
      className="h-7 w-auto max-w-40 object-contain opacity-60 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
    />
  );
}

function LogoItem({ logo, decorative }: { logo: Logo; decorative: boolean }) {
  return (
    <li className="flex items-center not-has-[img]:hidden">
      {logo.websiteUrl && !decorative ? (
        <a
          href={logo.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={logo.name}
          className="group flex min-h-11 items-center outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <LogoImage logo={logo} decorative={false} />
        </a>
      ) : (
        <span className="group flex min-h-11 items-center">
          <LogoImage logo={logo} decorative={decorative} />
        </span>
      )}
    </li>
  );
}

export function HomeBrands({ data, copy }: HomeSectionProps) {
  const logos: Logo[] = [];
  for (const brand of data.site.brands) {
    if (brand.logoUrl) {
      logos.push({ id: brand.id, name: brand.name, logoUrl: brand.logoUrl, websiteUrl: brand.websiteUrl });
    }
  }
  if (logos.length === 0) return null;

  const heading = copy.title || copy.kicker;
  const marquee = logos.length > MARQUEE_THRESHOLD;

  return (
    <HomeSection
      tone="paper"
      labelledBy={heading ? "brands-heading" : undefined}
      className="py-7 not-has-[img]:hidden md:py-8"
    >
      {heading ? (
        <h2 id="brands-heading" className="mb-6 text-center text-sm font-semibold text-muted-foreground">
          {heading}
        </h2>
      ) : null}
      {marquee ? (
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)] motion-reduce:overflow-x-auto">
          <div className="h-marquee flex w-max">
            <ul className="flex shrink-0 items-center gap-12 pr-12">
              {logos.map((logo) => (
                <LogoItem key={logo.id} logo={logo} decorative={false} />
              ))}
            </ul>
            <ul className="flex shrink-0 items-center gap-12 pr-12 motion-reduce:hidden" aria-hidden>
              {logos.map((logo) => (
                <LogoItem key={logo.id} logo={logo} decorative />
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
          {logos.map((logo) => (
            <LogoItem key={logo.id} logo={logo} decorative={false} />
          ))}
        </ul>
      )}
    </HomeSection>
  );
}
