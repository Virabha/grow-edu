"use client";

import Link from "next/link";
import { CheckCircle2, CreditCard, QrCode } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQRSettings } from "@/features/payments/hooks/use-payments";

const UNAVAILABLE_GATEWAYS = [
  {
    name: "Razorpay",
    detail:
      "Integration code exists but stays switched off unless server credentials are present. It is not configured on this deployment and cannot be enabled from this screen.",
  },
  {
    name: "PhonePe",
    detail: "Not implemented. No checkout, webhook or refund path exists.",
  },
  {
    name: "Stripe",
    detail: "Not implemented. It is not a recognised payment method on this platform.",
  },
];

export default function PaymentGatewaySettingsPage() {
  const { data, isLoading, isError } = useQRSettings();
  const pending = isLoading || isError;

  const hasQr = Boolean(data?.qrImageUrl);
  const hasUpi = Boolean(data?.upiId);
  const hasBank = Boolean(
    data?.bankAccountNumber && data?.bankIfsc && data?.bankName && data?.bankAccountHolder,
  );
  const manualConfigured = hasQr || hasUpi || hasBank;

  const configuredParts = [
    hasQr ? "QR image" : null,
    hasUpi ? "UPI ID" : null,
    hasBank ? "Bank transfer" : null,
  ].filter(Boolean) as string[];

  return (
    <PageLayout
      header="Payment methods"
      description="How course and batch fees are actually collected on this platform."
    >
      <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,640px)_1fr]">
        <Card>
          <CardContent className="space-y-4 py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-display text-xl font-medium text-foreground">
                    Manual UPI / QR
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The learner pays to your UPI, QR or bank account, uploads a payment
                    proof, and an admin approves it. Approval is what unlocks the batch.
                  </p>
                </div>
              </div>
              {pending ? (
                <Skeleton className="h-5 w-24 rounded-md" />
              ) : manualConfigured ? (
                <Badge className="shrink-0">Live</Badge>
              ) : (
                <Badge variant="destructive" className="shrink-0">
                  Not configured
                </Badge>
              )}
            </div>

            {isError ? (
              <p className="text-xs text-muted-foreground">
                Could not load the current UPI / QR details, so their status is unknown
                here. Open the details page to check.
              </p>
            ) : isLoading ? (
              <Skeleton className="h-10 w-full rounded-md" />
            ) : manualConfigured ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                Learners are shown: {configuredParts.join(", ")}.
              </p>
            ) : (
              <p className="text-xs text-destructive">
                No QR image, UPI ID or bank details are saved, so checkout has nothing to
                show learners. This is the only payment method that works — configure it.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button asChild size="sm">
                <Link href="/admin/settings/payments">Edit UPI / QR details</Link>
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link href="/admin/payments">Review payment proofs</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-display text-xl font-medium text-foreground">
                    Online gateways
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Automated card and UPI checkout is not part of this platform. No
                    gateway takes money today, and nothing on this screen would turn one
                    on.
                  </p>
                </div>
              </div>
              <Badge variant="secondary" className="shrink-0">
                Not enabled
              </Badge>
            </div>

            <ul className="space-y-3 border-t border-border pt-4">
              {UNAVAILABLE_GATEWAYS.map((gateway) => (
                <li key={gateway.name} className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {gateway.name}
                    </span>
                    <Badge variant="outline">Unavailable</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{gateway.detail}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  );
}
