"use client";

import * as React from "react";
import { ImageIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SecureImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: LucideIcon;
  fallbackInitials?: string;
}

function initialsFromLabel(label: string): string | null {
  const trimmed = label.trim();
  if (!trimmed) return null;

  const words = trimmed.split(/\s+/).filter(Boolean);
  const first = words[0];
  const second = words[1];
  if (first !== undefined && second !== undefined) {
    return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
  }

  return trimmed.slice(0, 2).toUpperCase();
}

function SecureImage({
  src,
  alt,
  className,
  fallbackIcon: FallbackIcon,
  fallbackInitials,
  ...props
}: SecureImageProps) {
  const [failed, setFailed] = React.useState(false);

  if (!src || failed) {
    const Icon = FallbackIcon ?? ImageIcon;
    const initials = fallbackInitials ?? initialsFromLabel(alt);

    return (
      <div
        className={cn(
          "flex items-center justify-center overflow-hidden bg-muted",
          className,
        )}
        role="img"
        aria-label={alt || undefined}
      >
        {FallbackIcon ? (
          <Icon
            className="size-4 shrink-0 text-muted-foreground/60"
            aria-hidden
          />
        ) : initials ? (
          <span className="text-xs font-semibold uppercase tracking-tight text-muted-foreground">
            {initials}
          </span>
        ) : (
          <Icon
            className="size-4 shrink-0 text-muted-foreground/60"
            aria-hidden
          />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={cn("object-cover", className)}
      loading="lazy"
      {...props}
      onError={(event) => {
        setFailed(true);
        props.onError?.(event);
      }}
    />
  );
}

export { SecureImage };
