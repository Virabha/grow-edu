import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const rowClass =
  "flex w-full min-w-0 items-center gap-3 rounded-md border border-border bg-card px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-primary/40";

export function ListRow({
  href,
  onClick,
  media,
  leading,
  title,
  meta,
  badges,
  trailing,
  disabled,
  className,
}: {
  href?: string;
  onClick?: () => void;
  media?: ReactNode;
  leading?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  badges?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {leading}
      {media}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {meta ? (
          <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
            {meta}
          </span>
        ) : null}
        {badges ? <span className="mt-1 flex flex-wrap items-center gap-1">{badges}</span> : null}
      </span>
      {trailing}
    </>
  );

  const classes = cn(rowClass, disabled && "pointer-events-none opacity-60", className);

  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={classes}>
        {body}
      </button>
    );
  }

  return <div className={classes}>{body}</div>;
}
