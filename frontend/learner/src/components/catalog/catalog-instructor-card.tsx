import Link from "next/link";
import { SecureImage } from "@/components/ui/secure-image";
import { tileStyle } from "@/components/home/sections/color-tile";
import { letterMark } from "@/components/catalog/letter-mark";

interface CatalogInstructorCardProps {
  href: string;
  name: string;
  index: number;
  specialty?: string;
  avatarUrl?: string | null;
}

export function CatalogInstructorCard({ href, name, index, specialty, avatarUrl }: CatalogInstructorCardProps) {
  return (
    <Link href={href} className="group block min-w-0 rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <div style={tileStyle(index)} className="relative aspect-[4/5] overflow-hidden rounded-[18px]">
        {avatarUrl ? (
          <SecureImage
            src={avatarUrl}
            alt=""
            fallbackInitials={letterMark(name)}
            className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <span className="h-display absolute inset-0 grid place-items-center text-6xl" aria-hidden>
            {letterMark(name)}
          </span>
        )}
      </div>
      <p className="mt-3 text-base font-semibold text-foreground group-hover:underline md:text-lg">{name}</p>
      {specialty ? <p className="mt-0.5 text-sm text-muted-foreground">{specialty}</p> : null}
    </Link>
  );
}
