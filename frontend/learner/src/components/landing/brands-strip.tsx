import Image from "next/image";
import { getSiteConfig } from "@/lib/site-config";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";

export async function BrandsStrip() {
  const { brands } = await getSiteConfig();
  const visible = brands.filter((b) => !!b.logoUrl);

  if (visible.length === 0) return null;

  return (
    <section className="border-y border-border bg-card py-3" aria-labelledby="brands-heading">
      <div className={catalogContainerClass}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <h2
            id="brands-heading"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground"
          >
            Partners
          </h2>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {visible.map((brand) => {
              const logo = (
                <Image
                  src={brand.logoUrl as string}
                  alt={brand.name}
                  width={120}
                  height={40}
                  className="h-6 w-auto object-contain opacity-60"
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
      </div>
    </section>
  );
}
