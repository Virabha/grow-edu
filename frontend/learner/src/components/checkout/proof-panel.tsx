"use client";

import { useEffect, useState } from "react";
import { Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pressClass } from "@/components/catalog/catalog-ui";
import { uploadFile } from "@/lib/api/upload";
import {
  useUploadProof,
  type CreateManualQRResponse,
} from "@/lib/hooks/use-payments";
import { cn } from "@/lib/utils";
import { getApiError } from "@/lib/api/errors";
import { ProofFileField } from "./proof-file";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const proofSchema = z.object({
  transactionId: z
    .string()
    .trim()
    .min(1, "Transaction ID is required.")
    .min(4, "Transaction ID must be at least 4 characters.")
    .max(64, "Transaction ID must be 64 characters or less.")
    .regex(
      /^[A-Za-z0-9\-_]+$/,
      "Only letters, numbers, hyphens, and underscores are allowed.",
    ),
  payerName: z
    .string()
    .trim()
    .max(120, "Payer name must be 120 characters or less.")
    .optional()
    .or(z.literal("")),
});

type ProofFormValues = z.infer<typeof proofSchema>;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-[11px] text-destructive">{message}</p>;
}

export function ProofPanel({
  pending,
  isAlreadySubmitted,
  onSubmitted,
}: {
  pending: CreateManualQRResponse;
  isAlreadySubmitted: boolean;
  onSubmitted?: () => void;
}) {
  const uploadProof = useUploadProof();
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isValid },
  } = useForm<ProofFormValues>({
    resolver: zodResolver(proofSchema),
    mode: "onChange",
    defaultValues: { transactionId: "", payerName: "" },
  });

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  const handleFile = (file: File | null) => {
    if (proofPreview) URL.revokeObjectURL(proofPreview);

    if (!file) {
      setProofFile(null);
      setProofPreview(null);
      setFileError(null);
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setProofFile(null);
      setProofPreview(null);
      setFileError("Upload a JPG, PNG, or WEBP image.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setProofFile(null);
      setProofPreview(null);
      setFileError("Image must be 5 MB or smaller.");
      return;
    }

    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
    setFileError(null);
  };

  const onSubmit = async (values: ProofFormValues) => {
    if (!proofFile) {
      setFileError("Attach your transaction screenshot first.");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadFile(proofFile, "payment-proofs");
      await uploadProof.mutateAsync({
        paymentId: pending.paymentId,
        proofUrl: url,
        transactionId: values.transactionId.trim(),
        payerName: values.payerName?.trim() || undefined,
      });
      toast.success("Proof submitted — awaiting admin review.");
      onSubmitted?.();
    } catch (err) {
      const apiError = getApiError(err, "Upload failed.");
      toast.error(apiError.message);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<ProofFormValues>, { message });
      }
    } finally {
      setUploading(false);
    }
  };

  const isBusy = uploading || uploadProof.isPending;
  const submitDisabled = !isValid || !proofFile || !!fileError || isBusy;

  if (isAlreadySubmitted) {
    return (
      <div className="flex items-start gap-3 py-1 text-sm text-amber-800 dark:text-amber-200">
        <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          We already received your proof. The admin is reviewing — we&apos;ll
          email you the moment it&apos;s confirmed.
        </p>
      </div>
    );
  }

  return (
    <form
      id="batch-checkout-proof"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label
          htmlFor="txn-id"
          className="font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          Transaction ID / UTR <span className="text-destructive">*</span>
        </Label>
        <Controller
          control={control}
          name="transactionId"
          render={({ field }) => (
            <Input
              {...field}
              id="txn-id"
              placeholder="e.g. 458912703456"
              autoComplete="off"
              inputMode="text"
              spellCheck={false}
              aria-invalid={!!errors.transactionId}
              className={cn(
                "h-10 font-mono",
                errors.transactionId &&
                  "border-destructive focus-visible:ring-destructive/30",
              )}
            />
          )}
        />
        <FieldError message={errors.transactionId?.message} />
        {!errors.transactionId ? (
          <p className="text-[11px] text-muted-foreground">
            Find this on your bank or UPI app after a successful payment.
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label
          htmlFor="payer-name"
          className="font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
        >
          Payer name (optional)
        </Label>
        <Controller
          control={control}
          name="payerName"
          render={({ field }) => (
            <Input
              {...field}
              id="payer-name"
              placeholder="Name shown on the receipt"
              aria-invalid={!!errors.payerName}
              className={cn(
                errors.payerName &&
                  "border-destructive focus-visible:ring-destructive/30",
              )}
            />
          )}
        />
        <FieldError message={errors.payerName?.message} />
      </div>

      <ProofFileField
        file={proofFile}
        preview={proofPreview}
        error={fileError}
        disabled={isBusy}
        onPick={handleFile}
      />

      <Button
        type="submit"
        className={cn("h-11 w-full gap-2 rounded-md", pressClass)}
        disabled={submitDisabled}
      >
        {isBusy ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Submitting…
          </>
        ) : (
          "Submit proof"
        )}
      </Button>
    </form>
  );
}
