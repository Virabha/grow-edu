import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SectionCopy } from "@/lib/home-copy";

export function SectionHeading({
  id,
  kicker,
  title,
  description,
  action,
  align = "left",
  size = "default",
}: {
  id?: string;
  kicker?: string;
  title?: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  align?: "left" | "center";
  size?: "default" | "marketing";
}) {
  const hasTitle = title !== undefined && title !== null && title !== "";
  if (!kicker && !hasTitle && !description && !action) return null;
  const marketing = size === "marketing";

  return (
    <div
      className={cn(
        "mb-3 flex flex-col gap-2",
        marketing ? "mb-8" : "border-b border-border pb-2",
        align === "center"
          ? "mx-auto max-w-2xl items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
      )}
    >
      <div className={cn(align === "left" && "max-w-xl")}>
        {kicker ? (
          <p
            className={cn(
              "font-semibold uppercase tracking-widest text-primary",
              marketing ? "text-xs" : "font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground",
            )}
          >
            {kicker}
          </p>
        ) : null}
        {hasTitle ? (
          <h2
            id={id}
            className={cn(
              "tracking-tight text-foreground",
              marketing
                ? "mt-1 text-xl font-bold sm:text-2xl md:text-3xl"
                : "text-base font-semibold",
            )}
          >
            {title}
          </h2>
        ) : null}
        {description ? (
          <p className={cn("text-sm text-muted-foreground", marketing ? "mt-1" : "mt-0.5")}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div className={cn(align === "left" && "self-start sm:self-end")}>
          {action}
        </div>
      ) : null}
    </div>
  );
}

export function ViewAllButton({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md border-2 border-primary px-6 py-2.5 text-sm font-semibold text-primary transition-all hover:bg-primary hover:text-primary-foreground"
    >
      {children}
      <ArrowRight className="size-4" />
    </Link>
  );
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="font-mono text-[11px] font-medium text-primary underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}

export function CopyHeading({
  id,
  copy,
  align = "left",
}: {
  id?: string;
  copy: SectionCopy;
  align?: "left" | "center";
}) {
  const action =
    copy.actionLabel && copy.actionHref ? (
      <TextLink href={copy.actionHref}>{copy.actionLabel}</TextLink>
    ) : undefined;
  return (
    <SectionHeading
      id={id}
      kicker={copy.kicker || undefined}
      title={copy.title || undefined}
      description={copy.description || undefined}
      action={action}
      align={align}
      size="marketing"
    />
  );
}
