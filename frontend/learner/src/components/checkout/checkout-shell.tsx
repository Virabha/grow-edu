"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export function CheckoutBackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit max-w-full shrink-0 items-center gap-0.5 rounded-md font-mono text-[11px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <ChevronLeft className="size-3.5" aria-hidden />
      {children}
    </Link>
  );
}

export function CheckoutFrame({
  back,
  kicker = "Checkout",
  title,
  left,
  right,
}: {
  back: ReactNode;
  kicker?: string;
  title: string;
  left: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom,0px)]">
      <header className="shrink-0 border-b border-border">
        <div
          className={cn(
            catalogContainerClass,
            "flex h-11 items-center gap-2.5",
          )}
        >
          {back}
          <span className="hidden h-3 w-px shrink-0 bg-border sm:block" aria-hidden />
          <p className="hidden font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground sm:block">
            {kicker}
          </p>
          <h1 className="min-w-0 truncate text-sm font-semibold text-foreground">
            {title}
          </h1>
        </div>
      </header>

      <div
        className={cn(
          catalogContainerClass,
          "flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden py-3 lg:flex-row lg:items-stretch lg:gap-5",
        )}
      >
        <div className="order-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden overscroll-y-contain max-lg:h-0 max-lg:basis-0 lg:order-1 lg:h-full">
          <ScrollArea className="h-full min-h-0 w-full">
            <div className="pr-2 pb-8">{left}</div>
          </ScrollArea>
        </div>

        {right ? (
          <div className="order-1 w-full shrink-0 max-lg:max-h-[42vh] max-lg:overflow-y-auto lg:order-2 lg:h-full lg:w-[20.5rem] lg:overflow-y-auto lg:overscroll-y-contain">
            {right}
          </div>
        ) : null}
      </div>
    </div>
  );
}
