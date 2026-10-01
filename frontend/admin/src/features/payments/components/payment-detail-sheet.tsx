"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  CopyIcon,
  ExternalLink,
  Loader2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PaymentStatusBadge } from "./payment-status-badge";
import type { PaymentDetail } from "../api/payments.api";
import { useApprovePayment, useRejectPayment } from "../hooks/use-payments";
import { getApiError } from "@/lib/api/errors";

type Action = "approve" | "reject" | null;

const LABEL_CLS = "text-xs font-medium text-muted-foreground";

const REJECTION_PRESETS = [
  "UTR mismatch",
  "Amount mismatch",
  "Unreadable proof",
];

function formatAmount(value: string | number) {
  return `₹${parseFloat(String(value)).toFixed(2)}`;
}

function Row({
  label,
  value,
  mono,
  copyable,
}: {
  label: string;
  value: string | number | null | undefined;
  mono?: boolean;
  copyable?: boolean;
}) {
  if (value == null || value === "") return null;
  const display = String(value);
  return (
    <div className="space-y-1">
      <p className={LABEL_CLS}>{label}</p>
      <div className="flex items-start justify-between gap-3">
        <p
          className={
            mono
              ? "min-w-0 break-all font-mono text-sm text-foreground"
              : "min-w-0 text-sm text-foreground"
          }
        >
          {display}
        </p>
        {copyable && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 shrink-0"
            onClick={() => {
              navigator.clipboard.writeText(display);
              toast.success(`${label} copied`);
            }}
            aria-label={`Copy ${label}`}
          >
            <CopyIcon className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

interface PaymentDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payment: PaymentDetail | undefined;
  isLoading: boolean;
}

export function PaymentDetailSheet({
  open,
  onOpenChange,
  payment,
  isLoading,
}: PaymentDetailSheetProps) {
  const approve = useApprovePayment();
  const reject = useRejectPayment();
  const [action, setAction] = useState<Action>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) {
      setAction(null);
      setNotes("");
    }
  }, [open]);

  const canReview =
    payment?.status === "PROOF_UPLOADED" || payment?.status === "PENDING";
  const isSubmitting = approve.isLoading || reject.isLoading;
  const approveLabel =
    payment?.status === "PENDING" ? "Mark paid" : "Approve";

  const onConfirm = async () => {
    if (!payment || !action) return;
    if (action === "reject" && !notes.trim()) {
      toast.error("Rejection notes are required.");
      return;
    }
    try {
      if (action === "approve") {
        await approve.mutateAsync({
          paymentId: payment.paymentId,
          notes: notes.trim() || undefined,
        });
        const successMsg =
          payment.status === "PENDING"
            ? "Payment marked as paid."
            : "Payment approved — learner enrolled.";
        if (payment.batchId) {
          toast.success(successMsg, {
            action: {
              label: "View batch",
              onClick: () =>
                window.open(`/admin/batches/${payment.batchId}`, "_blank"),
            },
          });
        } else {
          toast.success(successMsg);
        }
      } else {
        await reject.mutateAsync({
          paymentId: payment.paymentId,
          notes: notes.trim(),
        });
        toast.success("Payment rejected.");
      }
      setAction(null);
      setNotes("");
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiError(err, "Action failed.").message);
    }
  };

  const headerDescription = payment
    ? [
        payment.gateway,
        payment.batch?.title,
        payment.user?.email,
      ]
        .filter(Boolean)
        .join(" · ")
    : undefined;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
          <SheetHeader className="border-b border-border px-3 py-3 sm:px-5 sm:py-3.5">
            <SheetTitle>
              {payment
                ? formatAmount(payment.amount)
                : isLoading
                  ? "Loading…"
                  : "Payment"}
            </SheetTitle>
            {payment && (
              <>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <PaymentStatusBadge status={payment.status} />
                </div>
                {headerDescription && (
                  <SheetDescription className="text-pretty text-xs text-muted-foreground sm:text-sm">
                    {headerDescription}
                  </SheetDescription>
                )}
              </>
            )}
          </SheetHeader>

          <SheetBody className="space-y-5">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : payment ? (
              <>
                {(payment.originalAmount != null ||
                  (payment.discountAmount != null &&
                    parseFloat(String(payment.discountAmount)) > 0) ||
                  payment.coupon) && (
                  <>
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <div className="grid grid-cols-2 gap-4">
                        <Row label="Final" value={formatAmount(payment.amount)} />
                        {payment.originalAmount != null && (
                          <Row
                            label="Original"
                            value={formatAmount(payment.originalAmount)}
                          />
                        )}
                        {payment.discountAmount != null &&
                          parseFloat(String(payment.discountAmount)) > 0 && (
                            <Row
                              label="Discount"
                              value={`−${formatAmount(payment.discountAmount)}`}
                            />
                          )}
                        {payment.coupon && (
                          <Row
                            label="Coupon"
                            value={payment.coupon.couponCode}
                            mono
                          />
                        )}
                      </div>
                    </div>
                    <Separator />
                  </>
                )}

                <Section title="Identifiers">
                  <Row
                    label="Payment ID"
                    value={payment.paymentId}
                    mono
                    copyable
                  />
                  {payment.transactionId && (
                    <Row
                      label="Transaction ID / UTR"
                      value={payment.transactionId}
                      mono
                      copyable
                    />
                  )}
                  {payment.gateway && (
                    <Row label="Gateway" value={payment.gateway} />
                  )}
                </Section>

                <Separator />

                {(payment.payerName || payment.user) && (
                  <>
                    <Section title="Payer">
                      {payment.payerName && (
                        <Row label="Declared name" value={payment.payerName} />
                      )}
                      {payment.user && (
                        <>
                          <Row
                            label="Account holder"
                            value={
                              [payment.user.firstName, payment.user.lastName]
                                .filter(Boolean)
                                .join(" ") || "—"
                            }
                          />
                          <Row
                            label="Email"
                            value={payment.user.email}
                            copyable
                          />
                        </>
                      )}
                    </Section>
                    <Separator />
                  </>
                )}

                {(payment.batch || payment.itemType) && (
                  <>
                    <Section title="Item">
                      {payment.batch && (
                        <Row label="Batch" value={payment.batch.title} />
                      )}
                      {payment.itemType && (
                        <Row label="Type" value={payment.itemType} />
                      )}
                    </Section>
                    <Separator />
                  </>
                )}

                {payment.paymentProofUrl && (
                  <>
                    <Section title="Proof">
                      <a
                        href={payment.paymentProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block overflow-hidden rounded-xl border border-border bg-background"
                      >
                        <div className="relative aspect-video">
                          <Image
                            src={payment.paymentProofUrl}
                            alt="Payment proof"
                            fill
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                        <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs text-muted-foreground">
                          <span>Open full size</span>
                          <ExternalLink className="size-3.5 transition-colors group-hover:text-foreground" />
                        </div>
                        <p className="px-3 pb-2 text-[11px] text-muted-foreground">
                          Learners can attach JPG, PNG, or WEBP up to 5 MB.
                        </p>
                      </a>
                    </Section>
                    <Separator />
                  </>
                )}

                <Section title="Timeline">
                  <Row
                    label="Created"
                    value={new Date(payment.createdAt).toLocaleString()}
                  />
                  {payment.proofUploadedAt && (
                    <Row
                      label="Proof uploaded"
                      value={new Date(payment.proofUploadedAt).toLocaleString()}
                    />
                  )}
                  {payment.reviewedAt && (
                    <Row
                      label="Reviewed"
                      value={new Date(payment.reviewedAt).toLocaleString()}
                    />
                  )}
                  {payment.reviewer && (
                    <Row
                      label="Reviewed by"
                      value={
                        [payment.reviewer.firstName, payment.reviewer.lastName]
                          .filter(Boolean)
                          .join(" ") || payment.reviewer.email
                      }
                    />
                  )}
                  {payment.reviewNotes && (
                    <Row label="Review notes" value={payment.reviewNotes} />
                  )}
                </Section>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No payment data found.
              </p>
            )}
          </SheetBody>

          {canReview && (
            <SheetFooter className="px-3 sm:px-5">
              <Button
                type="button"
                variant="outline"
                className="h-9 w-full"
                disabled={isSubmitting}
                onClick={() => {
                  setAction("reject");
                  setNotes("");
                }}
              >
                <XCircle className="size-3.5" />
                Reject
              </Button>
              <Button
                type="button"
                className="h-9 w-full"
                disabled={isSubmitting}
                onClick={() => {
                  setAction("approve");
                  setNotes("");
                }}
              >
                <CheckCircle2 className="size-3.5" />
                {approveLabel}
              </Button>
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={!!action}
        onOpenChange={(o) => {
          if (!o) {
            setAction(null);
            setNotes("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === "approve"
                ? payment?.status === "PENDING"
                  ? "Mark this payment as paid?"
                  : "Approve and enrol the learner?"
                : "Reject this payment?"}
            </DialogTitle>
          </DialogHeader>

          {payment && (
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm">
              <p className="font-display text-base font-medium text-foreground">
                {payment.batch?.title || "Batch"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {payment.user?.email} · {formatAmount(payment.amount)} ·{" "}
                {payment.transactionId
                  ? `txn ${payment.transactionId}`
                  : "no txn id"}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="review-notes" className="text-xs font-medium">
              Notes
              {action === "reject" && (
                <span className="ml-0.5 text-destructive">*</span>
              )}
            </Label>
            {action === "reject" && (
              <div className="flex flex-wrap gap-1.5">
                {REJECTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                    onClick={() => setNotes(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}
            <Textarea
              id="review-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                action === "approve"
                  ? "Optional note for the record"
                  : "Why are you rejecting? This is shown to the learner."
              }
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              className="h-9"
              onClick={() => {
                setAction(null);
                setNotes("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={onConfirm}
              disabled={
                isSubmitting ||
                (action === "reject" && !notes.trim())
              }
              variant={action === "reject" ? "destructive" : "default"}
              className="h-9 gap-1.5"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {action === "approve" ? approveLabel : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
