import Link from "next/link";
import { SecureImage } from "@/components/ui/secure-image";
import { cn } from "@/lib/utils";
import {
  catalogActionClass,
  catalogRailClass,
  catalogRowClass,
  catalogThumbClass,
  letterTileClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { letterMark } from "@/components/catalog/letter-mark";

export function instructorInitials(name: string) {
  return letterMark(name);
}

interface CatalogInstructorCardProps {
  href: string;
  name: string;
  specialty?: string;
  avatarUrl?: string | null;
  actionLabel?: string;
}

export function CatalogInstructorCard({
  href,
  name,
  specialty,
  avatarUrl,
  actionLabel,
}: CatalogInstructorCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        catalogRowClass,
        catalogRailClass.instructor,
        pressClass,
      )}
    >
      {avatarUrl ? (
        <div className={catalogThumbClass}>
          <SecureImage
            src={avatarUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      ) : (
        <span className={letterTileClass}>{letterMark(name)}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        {specialty ? (
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {specialty}
          </p>
        ) : null}
      </div>
      {actionLabel ? <span className={catalogActionClass}>{actionLabel}</span> : null}
    </Link>
  );
}
