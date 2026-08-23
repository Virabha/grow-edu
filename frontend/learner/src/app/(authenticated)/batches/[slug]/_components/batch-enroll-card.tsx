import Link from "next/link";
import { CalendarDays, Globe, GraduationCap, Radio, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogDiscountPercent } from "@/components/catalog/catalog-listing-card";
import { cn } from "@/lib/utils";
import type { BatchDetail } from "@/lib/api/services/batches";
import { deliveryModeLabel, formatDate } from "./batch-helpers";
import { batchGoldRuleClass } from "./batch-ui";

export function batchCheckoutHref(slug: string) {
  return `/batches/${slug}/checkout`;
}

export function batchEnrollLabel(batch: BatchDetail) {
  if (batch.pendingPaymentId) {
    return batch.pendingPaymentStatus === "PROOF_UPLOADED"
      ? "View payment status"
      : "Complete payment";
  }
  return batch.price === 0 ? "Enroll for free" : "Enroll now";
}

export function BatchEnrollCard({
  batch,
  slug,
  tone = "dark",
}: {
  batch: BatchDetail;
  slug: string;
  tone?: "dark" | "light";
}) {
  const dark = tone === "dark";
  const discount = catalogDiscountPercent(batch.price, batch.compareAtPrice);
  const muted = dark ? "text-background/65" : "text-muted-foreground";
  const strong = dark ? "text-background" : "text-foreground";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl p-5",
        dark
          ? "border border-background/40 bg-background/10 backdrop-blur-md"
          : "border border-border/80 bg-card",
      )}
    >
      <div className={cn("absolute inset-x-0 top-0", batchGoldRuleClass)} aria-hidden />

      {batch.pendingPaymentId ? (
        <div
          className={cn(
            "mb-4 rounded-xl border p-3",
            dark
              ? "border-amber-300/35 bg-amber-400/15"
              : "border-amber-500/40 bg-amber-500/10",
          )}
        >
          <p
            className={cn(
              "text-sm font-medium",
              dark ? "text-amber-100" : "text-amber-700 dark:text-amber-400",
            )}
          >
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Your payment is under review"
              : "Your payment is not complete yet"}
          </p>
          <p className={cn("mt-1 text-xs", muted)}>
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "We have received your payment proof. You will be enrolled as soon as an admin approves it."
              : "Finish the payment to get access to this batch."}
          </p>
        </div>
      ) : null}

      <div className="flex items-baseline gap-2">
        {batch.price === 0 ? (
          <span className="font-display text-2xl font-medium text-primary">Free</span>
        ) : (
          <>
            <span className={cn("font-display text-2xl font-medium", strong)}>
              {batch.currency} {batch.price.toFixed(0)}
            </span>
            {batch.compareAtPrice && batch.compareAtPrice > batch.price ? (
              <span className={cn("text-sm line-through", muted)}>
                {batch.currency} {batch.compareAtPrice.toFixed(0)}
              </span>
            ) : null}
          </>
        )}
        {discount ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-semibold",
              dark
                ? "bg-background/90 text-foreground"
                : "bg-foreground/90 text-background",
            )}
          >
            −{discount}%
          </span>
        ) : null}
      </div>

      <Button asChild className="mt-4 h-10 w-full rounded-full text-sm">
        <Link href={batchCheckoutHref(slug)}>{batchEnrollLabel(batch)}</Link>
      </Button>

      <dl className={cn("mt-4 space-y-2.5 border-t pt-4 text-sm", dark ? "border-background/20" : "border-border/60")}>
        {batch.startDate ? (
          <Fact icon={CalendarDays} label="Starts" value={formatDate(batch.startDate)} muted={muted} strong={strong} />
        ) : (
          <Fact icon={CalendarDays} label="Pace" value="Self-paced" muted={muted} strong={strong} />
        )}
        {batch.endDate ? (
          <Fact icon={CalendarDays} label="Ends" value={formatDate(batch.endDate)} muted={muted} strong={strong} />
        ) : null}
        <Fact icon={Radio} label="Delivery" value={deliveryModeLabel(batch.deliveryMode)} muted={muted} strong={strong} />
        <Fact icon={Globe} label="Language" value={batch.language} muted={muted} strong={strong} />
        {batch.subjects.length > 0 ? (
          <Fact
            icon={GraduationCap}
            label="Subjects"
            value={String(batch.subjects.length)}
            muted={muted}
            strong={strong}
          />
        ) : null}
        {batch.capacity ? (
          <Fact icon={Users} label="Seats" value={String(batch.capacity)} muted={muted} strong={strong} />
        ) : null}
      </dl>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  muted,
  strong,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  muted: string;
  strong: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("inline-flex items-center gap-1.5", muted)}>
        <Icon className="size-3.5 shrink-0 opacity-70" />
        {label}
      </dt>
      <dd className={cn("font-medium", strong)}>{value}</dd>
    </div>
  );
}
