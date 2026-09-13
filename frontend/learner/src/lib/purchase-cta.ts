export type PurchaseCtaInput = {
  slug: string;
  price: number;
  currency: string;
  isLoggedIn: boolean;
  isEnrolled: boolean;
  pendingPaymentId?: string | null;
  pendingPaymentStatus?: "PENDING" | "PROOF_UPLOADED" | null;
  enrolledHref: string;
  enrolledLabel?: string;
};

export type PurchaseCta = { href: string; label: string };

export function buildPurchaseCta(input: PurchaseCtaInput): PurchaseCta {
  const checkout = `/batches/${input.slug}/checkout`;

  if (input.isEnrolled) {
    return {
      href: input.enrolledHref,
      label: input.enrolledLabel ?? "Go to batch",
    };
  }

  if (input.pendingPaymentId) {
    if (input.pendingPaymentStatus === "PROOF_UPLOADED") {
      return { href: checkout, label: "View payment status" };
    }
    return { href: checkout, label: "Complete payment" };
  }

  const dest = input.isLoggedIn
    ? checkout
    : `/login?redirect=${encodeURIComponent(checkout)}`;

  if (input.price === 0) {
    return {
      href: dest,
      label: input.isLoggedIn ? "Enroll for free" : "Sign in to enroll for free",
    };
  }

  return {
    href: dest,
    label: input.isLoggedIn
      ? `Enroll — ${input.currency} ${input.price.toFixed(0)}`
      : `Sign in to enroll — ${input.currency} ${input.price.toFixed(0)}`,
  };
}
