import Image from "next/image";
import { getSiteConfig } from "@/lib/site-config";

export async function BrandsStrip() {
  const { brands } = await getSiteConfig();
  const visible = brands.filter((b) => !!b.logoUrl);

  if (visible.length === 0) return null;

  return (
    <section className="border-y border-border/60 bg-muted/20 py-7" aria-labelledby="brands-heading">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h2
          id="brands-heading"
          className="text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
        >
          Trusted by teams at
        </h2>

        <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-5 sm:gap-x-12">
          {visible.map((brand) => {
            const logo = (
              <Image
                src={brand.logoUrl as string}
                alt={brand.name}
                width={120}
                height={40}
                className="h-7 w-auto object-contain opacity-60 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 sm:h-8"
              />
            );

            return (
              <li key={brand.id}>
                {brand.websiteUrl ? (
                  <a
                    href={brand.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={brand.name}
                  >
                    {logo}
                  </a>
                ) : (
                  logo
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
