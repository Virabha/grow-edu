"use client";

import Image from "next/image";
import type { QRPaymentSettings } from "@/lib/hooks/use-payments";
import { formatMoney } from "@/lib/format";
import { DetailRow } from "./copy-button";

export function PaymentPanel({
  qr,
  amount,
  currency,
}: {
  qr: QRPaymentSettings;
  amount: number;
  currency: string;
}) {
  const hasUpi = !!qr.upiId || !!qr.qrImageUrl;
  const hasBank =
    !!qr.bankAccountHolder ||
    !!qr.bankName ||
    !!qr.bankAccountNumber ||
    !!qr.bankIfsc;

  return (
    <div className="space-y-3">
      <p className="font-mono text-[11px] text-muted-foreground">
        Transfer {formatMoney(amount, currency)} exactly.
      </p>

      {hasUpi ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {qr.qrImageUrl ? (
            <div className="relative mx-auto aspect-square w-full max-w-[11.5rem] shrink-0 overflow-hidden rounded-md border border-border bg-white sm:mx-0 sm:size-40">
              <Image
                src={qr.qrImageUrl}
                alt="Payment QR code"
                fill
                className="object-contain p-1.5"
                sizes="160px"
                unoptimized
              />
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              UPI
            </p>
            {qr.upiId ? (
              <DetailRow label="UPI ID" value={qr.upiId} mono copyable />
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                Scan the QR with any UPI app.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {hasBank ? (
        <div className={hasUpi ? "border-t border-border pt-2" : undefined}>
          <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Bank transfer
          </p>
          {qr.bankAccountHolder ? (
            <DetailRow label="Name" value={qr.bankAccountHolder} />
          ) : null}
          {qr.bankName ? <DetailRow label="Bank" value={qr.bankName} /> : null}
          {qr.bankAccountNumber ? (
            <DetailRow
              label="Account"
              value={qr.bankAccountNumber}
              mono
              copyable
            />
          ) : null}
          {qr.bankIfsc ? (
            <DetailRow label="IFSC" value={qr.bankIfsc} mono copyable />
          ) : null}
        </div>
      ) : null}

      {!hasUpi && !hasBank ? (
        <p className="text-sm text-muted-foreground">
          Payment details are not listed yet.
        </p>
      ) : null}

      {qr.instructions ? (
        <p className="border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
          {qr.instructions}
        </p>
      ) : null}
    </div>
  );
}
