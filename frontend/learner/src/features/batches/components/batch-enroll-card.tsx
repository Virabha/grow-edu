import Link from "next/link";
import { CalendarDays, Globe, GraduationCap, Radio, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogDiscountPercent } from "@/components/catalog/catalog-listing-card";
import { catalogRailClass, pressClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/store/auth-store";
import { buildPurchaseCta } from "@/lib/purchase-cta";
import type { BatchDetail } from "@/lib/api/services/batches";
import { deliveryModeLabel, formatDate } from "../lib/batch-helpers";

export function batchCheckoutHref(slug: string) {
  return `/batches/${slug}/checkout`;
}

export function batchPurchaseCta(
  batch: BatchDetail,
  slug: string,
  isLoggedIn: boolean,
) {
  return buildPurchaseCta({
    slug,
    price: batch.price,
    currency: batch.currency,
    isLoggedIn,
    isEnrolled: batch.isEnrolled,
    pendingPaymentId: batch.pendingPaymentId,
    pendingPaymentStatus: batch.pendingPaymentStatus,
    enrolledHref: `/batches/${slug}`,
    enrolledLabel: "Go to batch",
  });
}

export function batchEnrollLabel(batch: BatchDetail, isLoggedIn = true) {
  return batchPurchaseCta(batch, batch.slug, isLoggedIn).label;
}

export function BatchEnrollCard({
  batch,
  slug,
}: {
  batch: BatchDetail;
  slug: string;
}) {
  const { user } = useAuthStore();
  const isLoggedIn = !!user;
  const cta = batchPurchaseCta(batch, slug, isLoggedIn);
  const discount = catalogDiscountPercent(batch.price, batch.compareAtPrice);

  return (
    <div className={cn("rounded-md border border-border bg-card p-4", catalogRailClass.batch)}>
      {batch.pendingPaymentId && !batch.isEnrolled ? (
        <div className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Your payment is under review"
              : "Your payment is not complete yet"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "We have received your payment proof. You will be enrolled as soon as an admin approves it."
              : "Finish the payment to get access to this batch."}
          </p>
        </div>
      ) : null}

      <div className="flex items-baseline gap-2">
        {batch.price === 0 ? (
          <span className="font-mono text-2xl font-semibold text-primary">Free</span>
        ) : (
          <>
            <span className="font-mono text-2xl font-semibold text-foreground">
              {batch.currency} {batch.price.toFixed(0)}
            </span>
            {batch.compareAtPrice && batch.compareAtPrice > batch.price ? (
              <span className="font-mono text-sm text-muted-foreground line-through">
                {batch.currency} {batch.compareAtPrice.toFixed(0)}
              </span>
            ) : null}
          </>
        )}
        {discount ? (
          <span className="rounded-md bg-primary px-2 py-0.5 font-mono text-[11px] font-medium text-primary-foreground">
            −{discount}%
          </span>
        ) : null}
      </div>

      <Button
        asChild
        className={cn(
          "mt-4 h-10 w-full rounded-md text-sm",
          pressClass,
        )}
      >
        <Link href={cta.href}>{cta.label}</Link>
      </Button>

      <dl className="mt-4 space-y-2.5 border-t border-border pt-4 text-sm">
        {batch.startDate ? (
          <Fact icon={CalendarDays} label="Starts" value={formatDate(batch.startDate)} />
        ) : (
          <Fact icon={CalendarDays} label="Pace" value="Self-paced" />
        )}
        {batch.endDate ? (
          <Fact icon={CalendarDays} label="Ends" value={formatDate(batch.endDate)} />
        ) : null}
        <Fact icon={Radio} label="Delivery" value={deliveryModeLabel(batch.deliveryMode)} />
        <Fact icon={Globe} label="Language" value={batch.language} />
        {batch.subjects.length > 0 ? (
          <Fact icon={GraduationCap} label="Subjects" value={String(batch.subjects.length)} />
        ) : null}
        {batch.capacity ? (
          <Fact icon={Users} label="Seats" value={String(batch.capacity)} />
        ) : null}
      </dl>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5 shrink-0 opacity-70" />
        {label}
      </dt>
      <dd className="font-mono text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}
