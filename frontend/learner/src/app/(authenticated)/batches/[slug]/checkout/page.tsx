"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BatchReceipt } from "@/components/checkout/batch-receipt";
import {
  CheckoutBackLink,
  CheckoutFrame,
} from "@/components/checkout/checkout-shell";
import {
  CheckoutAccordion,
  CheckoutAccordionItem,
  CheckoutHowToPay,
  CheckoutOrderFacts,
} from "@/components/checkout/checkout-steps";
import {
  CheckoutAlert,
  CheckoutComplete,
  CheckoutPreparing,
  CheckoutReviewBanner,
  CheckoutSkeleton,
} from "@/components/checkout/checkout-status";
import { PaymentPanel } from "@/components/checkout/payment-panel";
import { ProofPanel } from "@/components/checkout/proof-panel";
import { pressClass } from "@/components/catalog/catalog-ui";
import {
  useBatchBySlug,
  useStartBatchCheckout,
} from "@/lib/hooks/use-batches";
import {
  useMyPayment,
  useQRSettings,
  type CreateManualQRResponse,
} from "@/lib/hooks/use-payments";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

export default function BatchCheckoutPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(props.params);
  const router = useRouter();
  const { data: batch, isLoading } = useBatchBySlug(slug);
  const startCheckout = useStartBatchCheckout();
  const { data: qrSettings } = useQRSettings();
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const { data: payment } = useMyPayment(paymentId);
  const startedKey = useRef<string | null>(null);

  useEffect(() => {
    if (!batch || paymentId !== null) return;
    if (batch.isEnrolled) {
      router.replace(`/batches/${slug}`);
      return;
    }
    if (startedKey.current === batch.batchId) return;
    startedKey.current = batch.batchId;
    startCheckout
      .mutateAsync({ batchId: batch.batchId })
      .then((res) => {
        if (res.enrolled) {
          toast.success("Enrolled — it was free!");
          router.replace(`/batches/${slug}`);
          return;
        }
        if (res.paymentId) setPaymentId(res.paymentId);
      })
      .catch((err) => {
        setInitError(getApiError(err, "Failed to start checkout").message);
      });
  }, [batch, paymentId, router, slug, startCheckout]);

  const pending: CreateManualQRResponse | null = useMemo(() => {
    if (!payment || !qrSettings || !paymentId) return null;
    return {
      paymentId,
      amount: Number(payment.amount),
      currency: payment.currency,
      status: payment.status,
      qrSettings,
    };
  }, [payment, qrSettings, paymentId]);

  if (isLoading) {
    return (
      <CheckoutFrame
        back={<CheckoutBackLink href="/batches">Back to batches</CheckoutBackLink>}
        title="Loading…"
        left={<CheckoutSkeleton />}
        right={<CheckoutSkeleton />}
      />
    );
  }

  if (!batch) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-10">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-md bg-muted/30">
          <GraduationCap className="size-10 text-muted-foreground/50" />
        </div>
        <h1 className="mb-3 text-2xl font-semibold text-foreground sm:text-3xl">
          Batch not found
        </h1>
        <p className="mx-auto mb-6 max-w-md text-center text-sm text-muted-foreground">
          The batch you&apos;re trying to enroll in doesn&apos;t exist.
        </p>
        <Button asChild size="sm" className={cn("w-fit", pressClass)}>
          <Link href="/batches">
            <ArrowLeft className="size-3.5" />
            Browse all batches
          </Link>
        </Button>
      </div>
    );
  }

  const submitted =
    payment?.status === "PROOF_UPLOADED" || payment?.status === "COMPLETED";
  const completed = payment?.status === "COMPLETED";
  const noPaymentMethod =
    qrSettings !== undefined &&
    !qrSettings.qrImageUrl &&
    !qrSettings.upiId &&
    !qrSettings.bankAccountNumber;
  const due = pending?.amount ?? batch.price;
  const receiptStatus = completed
    ? "enrolled"
    : noPaymentMethod
      ? "blocked"
      : submitted
        ? "review"
        : "due";

  const retry = () => {
    setInitError(null);
    startCheckout
      .mutateAsync({ batchId: batch.batchId })
      .then((res) => {
        if (res.enrolled) {
          toast.success("Enrolled");
          router.replace(`/batches/${slug}`);
        } else if (res.paymentId) {
          setPaymentId(res.paymentId);
        }
      })
      .catch((err) => {
        setInitError(getApiError(err, "Failed to start checkout").message);
      });
  };

  return (
    <CheckoutFrame
      back={
        <div className="flex items-center gap-2">
          <CheckoutBackLink href={`/batches/${slug}`}>Back to batch</CheckoutBackLink>
          <Button asChild variant="outline" size="sm" className="h-7 px-2 text-xs">
            <Link href={`/batches/${slug}`}>Cancel</Link>
          </Button>
        </div>
      }
      title={completed ? "All set" : "Pay to enroll"}
      left={
        <div className="space-y-3">
          {!initError && !completed && noPaymentMethod ? (
            <CheckoutAlert
              title="This batch cannot take payments yet"
              body={`No UPI ID, bank account or payment QR has been set up, so there is no way to pay the ${batch.currency} ${batch.price.toFixed(0)} fee. Please ask the team to finish setting up payments, then come back.`}
            />
          ) : null}

          {initError ? (
            <CheckoutAlert title="Can't start checkout" body={initError}>
              <Button
                size="sm"
                className={cn("h-9 w-fit rounded-md", pressClass)}
                onClick={retry}
              >
                Try again
              </Button>
            </CheckoutAlert>
          ) : completed ? (
            <CheckoutComplete slug={slug} />
          ) : null}

          <CheckoutAccordion
            defaultValue={
              completed || noPaymentMethod || initError
                ? ["order"]
                : ["order", "pay", "proof"]
            }
          >
            <CheckoutAccordionItem
              value="order"
              index="01"
              title="Order"
              hint="Batch details"
            >
              <CheckoutOrderFacts batch={batch} />
            </CheckoutAccordionItem>

            {!completed && !initError ? (
              <CheckoutAccordionItem
                value="pay"
                index="02"
                title="Payment"
                hint="UPI or bank"
              >
                {noPaymentMethod ? (
                  <p className="text-sm text-muted-foreground">
                    Payment details will appear here once the team finishes setup.
                  </p>
                ) : !pending || startCheckout.isPending ? (
                  <CheckoutPreparing />
                ) : (
                  <PaymentPanel
                    qr={pending.qrSettings}
                    amount={pending.amount}
                    currency={pending.currency}
                  />
                )}
              </CheckoutAccordionItem>
            ) : null}

            {!completed && !initError && !noPaymentMethod ? (
              <CheckoutAccordionItem
                value="proof"
                index="03"
                title="Upload proof"
                hint="UTR + screenshot"
              >
                {!pending || startCheckout.isPending ? (
                  <CheckoutPreparing />
                ) : (
                  <>
                    {submitted ? <CheckoutReviewBanner /> : null}
                    <ProofPanel pending={pending} isAlreadySubmitted={submitted} />
                  </>
                )}
              </CheckoutAccordionItem>
            ) : null}

            {!completed && !noPaymentMethod ? (
              <CheckoutAccordionItem
                value="how"
                index="04"
                title="How to pay"
                hint="Four steps"
              >
                <CheckoutHowToPay instructions={qrSettings?.instructions} />
              </CheckoutAccordionItem>
            ) : null}
          </CheckoutAccordion>
        </div>
      }
      right={
        <BatchReceipt
          batch={batch}
          dueAmount={due}
          paymentId={paymentId}
          status={receiptStatus}
          action={
            completed ? (
              <Button asChild className={cn("h-11 w-full rounded-md", pressClass)}>
                <Link href={`/batches/${slug}`}>Open batch</Link>
              </Button>
            ) : undefined
          }
        />
      }
    />
  );
}
