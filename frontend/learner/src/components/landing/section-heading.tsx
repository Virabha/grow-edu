import Link from "next/link";
import { cn } from "@/lib/utils";

export function SectionHeading({
  id,
  kicker,
  title,
  description,
  action,
  align = "left",
}: {
  id?: string;
  kicker?: string;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div
      className={cn(
        "mb-3 flex flex-col gap-2 border-b border-border pb-2",
        align === "center"
          ? "mx-auto max-w-2xl items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
      )}
    >
      <div className={cn(align === "left" && "max-w-xl")}>
        {kicker ? (
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {kicker}
          </p>
        ) : null}
        <h2 id={id} className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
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
