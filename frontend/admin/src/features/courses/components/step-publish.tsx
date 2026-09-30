"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Rocket,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query-keys";
import type { Batch } from "@/features/batches/types";
import { CourseCertificateCard } from "@/features/certificates/components/course-certificate-card";
import { apiErrorCode, courseNotReadyToastMessage } from "../lib/course-not-ready";
import {
  readinessKeys,
  useCourseReadiness,
  type ReadinessStep,
} from "../hooks/use-course-readiness";
import { ReadinessChecklist } from "./readiness-checklist";
import { CourseInstructors } from "./course-instructors";
import type { CourseStepProps } from "./step-props";
import { ReviewHistory } from "./review-history";

interface StepPublishProps extends CourseStepProps {
  onGoToStep: (step: ReadinessStep) => void;
  onBatchChanged: (batch: Batch) => void;
}

type PricingModel = "FREE" | "PAID";

const NEEDS_A_PRICE =
  "Enter a price above ₹0, or switch this course to Free";

function priceProblem(model: PricingModel, raw: string): string | null {
  if (model === "FREE") return null;
  const text = raw.trim();
  if (text === "") return NEEDS_A_PRICE;
  const value = Number(text);
  if (!Number.isFinite(value)) return "Enter the price as a number, like 999";
  if (value < 0) return "A price cannot be negative";
  if (value === 0) return NEEDS_A_PRICE;
  return null;
}

function compareAtProblem(
  model: PricingModel,
  priceRaw: string,
  raw: string,
): string | null {
  if (model === "FREE") return null;
  const text = raw.trim();
  if (text === "") return null;
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return "Enter the compare-at price as a number, like 1499";
  }
  if (value < 0) return "A compare-at price cannot be negative";
  const price = Number(priceRaw.trim());
  if (priceRaw.trim() !== "" && Number.isFinite(price) && value <= price) {
    return "The compare-at price has to be higher than the price, or leave it empty";
  }
  return null;
}

function FieldError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1 text-xs text-destructive"
    >
      <AlertCircle className="size-3 shrink-0" />
      {message}
    </p>
  );
}

export function StepPublish({
  batch,
  editable,
  capabilities,
  autosave,
  applyLocally,
  onGoToStep,
  onBatchChanged,
  mode = "author",
}: StepPublishProps) {
  const qc = useQueryClient();
  const [working, setWorking] = useState<string | null>(null);
  const [publishAt, setPublishAt] = useState<Date | undefined>();
  const [publishOpen, setPublishOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawNotes, setWithdrawNotes] = useState("");
  const [freeConfirmOpen, setFreeConfirmOpen] = useState(false);
  const [noChangesOpen, setNoChangesOpen] = useState(false);
  const [showScheduling, setShowScheduling] = useState(false);
  const { data: readiness } = useCourseReadiness(batch.batchId);

  const isAdmin = capabilities.canEditCommercials;
  const commercialsEditable = editable && isAdmin;
  const authorActionsVisible = mode !== "review";

  const [model, setModel] = useState<PricingModel>(
    batch.price === 0 ? "FREE" : "PAID",
  );
  const [priceText, setPriceText] = useState(
    batch.price === 0 ? "" : String(batch.price),
  );
  const [compareText, setCompareText] = useState(
    batch.compareAtPrice === null ? "" : String(batch.compareAtPrice),
  );

  const priceError = priceProblem(model, priceText);
  const compareError = compareAtProblem(model, priceText, compareText);
  const pricingInvalid = priceError !== null || compareError !== null;

  const commit = useCallback(
    (patch: Record<string, unknown>) => {
      applyLocally(patch as Partial<Batch>);
      autosave.set(patch);
    },
    [applyLocally, autosave],
  );

  const onPriceChange = useCallback(
    (raw: string) => {
      setPriceText(raw);
      if (priceProblem("PAID", raw) !== null) return;
      commit({ price: Number(raw.trim()) });
    },
    [commit],
  );

  const onCompareChange = useCallback(
    (raw: string) => {
      setCompareText(raw);
      if (compareAtProblem("PAID", priceText, raw) !== null) return;
      commit({
        compareAtPrice: raw.trim() === "" ? null : Number(raw.trim()),
      });
    },
    [commit, priceText],
  );

  const switchToFree = useCallback(() => {
    setModel("FREE");
    setPriceText("");
    setCompareText("");
    setFreeConfirmOpen(false);
    commit({ price: 0, compareAtPrice: null });
  }, [commit]);

  const onModelChange = useCallback(
    (next: string) => {
      if (next === "FREE") {
        if (batch.price === 0) {
          setModel("FREE");
          setPriceText("");
          setCompareText("");
          return;
        }
        setFreeConfirmOpen(true);
        return;
      }
      setModel("PAID");
    },
    [batch.price],
  );

  const refreshLifecycle = useCallback(() => {
    void qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
    void qc.invalidateQueries({ queryKey: queryKeys.batches.detail(batch.batchId) });
    void qc.invalidateQueries({ queryKey: ["course-review"] });
    void qc.invalidateQueries({ queryKey: readinessKeys.detail(batch.batchId) });
    void qc.invalidateQueries({ queryKey: ["courses", "capabilities", batch.batchId] });
  }, [qc, batch.batchId]);

  const post = useCallback(
    (path: string, body: Record<string, unknown> = {}) =>
      apiClient
        .post<Batch>(`/admin/courses/${batch.batchId}/${path}`, body)
        .then((r) => r.data),
    [batch.batchId],
  );

  const act = useCallback(
    async (
      label: string,
      run: () => Promise<Batch>,
      onFailure?: (error: unknown) => boolean,
    ) => {
      setWorking(label);
      try {
        await autosave.flush();
        onBatchChanged(await run());
        refreshLifecycle();
        toast.success(label);
      } catch (error) {
        if (onFailure?.(error) === true) return;
        const api = getApiError(error, `Could not ${label.toLowerCase()}`);
        toast.error(courseNotReadyToastMessage(error, api.message));
      } finally {
        setWorking(null);
      }
    },
    [autosave, onBatchChanged, refreshLifecycle],
  );

  const sendForReview = useCallback(
    (confirmNoChanges: boolean) =>
      act(
        "Sent for review",
        () =>
          post(
            "submit-for-review",
            confirmNoChanges ? { confirmNoChanges: true } : {},
          ),
        (error) => {
          if (apiErrorCode(error) !== "NO_CHANGES_SINCE_REVIEW") return false;
          setNoChangesOpen(true);
          return true;
        },
      ),
    [act, post],
  );

  const canSendForReview =
    (readiness === undefined || readiness.submittable === true) &&
    !pricingInvalid;

  const sendBlockedReason = useMemo(() => {
    if (pricingInvalid) return "Fix the pricing errors first";
    if (readiness !== undefined && readiness.submittable !== true) {
      return "Finish the checklist items before sending for review";
    }
    return null;
  }, [pricingInvalid, readiness]);

  const approvedNotPublished =
    batch.reviewState === "APPROVED" && batch.publishedAt === null;
  const scheduled = batch.scheduledPublishAt !== null;

  const publishBlockedReason = useMemo(() => {
    if (!capabilities.canPublish) {
      return "Only a platform admin can publish a course";
    }
    if (pricingInvalid) return "Fix the pricing errors first";
    if (scheduled) {
      return `Already scheduled to go live on ${new Date(
        batch.scheduledPublishAt ?? "",
      ).toLocaleString()} — cancel the schedule to publish now`;
    }
    return null;
  }, [
    batch.scheduledPublishAt,
    capabilities.canPublish,
    pricingInvalid,
    scheduled,
  ]);

  useEffect(() => {
    if (approvedNotPublished && scheduled) setShowScheduling(true);
  }, [approvedNotPublished, scheduled]);

  return (
    <div className="min-w-0 space-y-6">
      <section className="space-y-3">
        <header className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Review
          </h2>
        </header>

        <ReadinessChecklist batchId={batch.batchId} onGoToStep={onGoToStep} />

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {authorActionsVisible &&
            (batch.reviewState === "DRAFT" ||
              batch.reviewState === "CHANGES_REQUESTED") && (
              <Button
                className="h-9 w-full sm:w-auto"
                disabled={working !== null || !canSendForReview}
                title={sendBlockedReason ?? undefined}
                onClick={() => void sendForReview(false)}
              >
                {working === "Sent for review" ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Send />
                )}
                Send for review
              </Button>
            )}

          {authorActionsVisible && batch.reviewState === "PENDING_REVIEW" && (
            <Button
              variant="outline"
              className="h-9 w-full sm:w-auto"
              disabled={working !== null}
              onClick={() => setWithdrawOpen(true)}
            >
              Withdraw submission
            </Button>
          )}
        </div>

        {sendBlockedReason !== null &&
          authorActionsVisible &&
          (batch.reviewState === "DRAFT" ||
            batch.reviewState === "CHANGES_REQUESTED") && (
            <FieldError message={sendBlockedReason} />
          )}

        {batch.reviewNotes && batch.reviewState === "CHANGES_REQUESTED" && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3">
            <p className="text-xs font-medium text-foreground">
              What the reviewer asked for
            </p>
            <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
              {batch.reviewNotes}
            </p>
          </div>
        )}
      </section>

      {authorActionsVisible && approvedNotPublished && (
        <>
          <Separator />
          <section className="space-y-3">
            <header className="space-y-0.5">
              <h2 className="text-sm font-medium tracking-tight text-foreground">
                Go live
              </h2>
              <p className="text-xs text-muted-foreground">
                {scheduled
                  ? `This course goes live on ${new Date(
                      batch.scheduledPublishAt ?? "",
                    ).toLocaleString()}.`
                  : "This course is approved. Publishing puts it in front of learners."}
              </p>
            </header>

            {scheduled ? (
              <Button
                className="h-9 w-full sm:w-auto"
                variant="outline"
                disabled={working !== null || !capabilities.canPublish}
                title={
                  capabilities.canPublish
                    ? undefined
                    : "Only a platform admin can change the launch plan"
                }
                onClick={() =>
                  void act("Schedule cancelled", () =>
                    apiClient
                      .delete<Batch>(
                        `/admin/courses/${batch.batchId}/schedule-publication`,
                      )
                      .then((r) => r.data),
                  )
                }
              >
                Cancel the schedule
              </Button>
            ) : (
              <Button
                className="h-9 w-full sm:w-auto"
                disabled={working !== null || publishBlockedReason !== null}
                title={publishBlockedReason ?? undefined}
                onClick={() => setPublishOpen(true)}
              >
                {working === "Published" ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Rocket />
                )}
                Publish now
              </Button>
            )}

            {publishBlockedReason !== null && !scheduled && (
              <FieldError message={publishBlockedReason} />
            )}

            {!scheduled && capabilities.canPublish && (
              <>
                {showScheduling ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="min-w-0 flex-1 space-y-1.5 sm:min-w-[220px]">
                      <Label htmlFor="publish-at" className="text-xs font-medium">
                        Publish at
                      </Label>
                      <DateTimePicker
                        id="publish-at"
                        value={publishAt}
                        onChange={setPublishAt}
                        placeholder="Date and time"
                        className="h-9"
                      />
                    </div>
                    <Button
                      variant="outline"
                      className="h-9 w-full sm:w-auto"
                      disabled={
                        working !== null || !publishAt || pricingInvalid
                      }
                      title={
                        pricingInvalid
                          ? "Fix the pricing errors first"
                          : !publishAt
                            ? "Pick a date and time first"
                            : undefined
                      }
                      onClick={() => {
                        const when = publishAt;
                        if (!when) return;
                        void act("Scheduled", () =>
                          post("schedule-publication", {
                            publishAt: when.toISOString(),
                          }),
                        );
                      }}
                    >
                      <CalendarClock />
                      Schedule
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-9 w-full sm:w-auto"
                      onClick={() => setShowScheduling(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="link"
                    className="h-auto p-0 text-xs"
                    onClick={() => setShowScheduling(true)}
                  >
                    Schedule it for later instead
                  </Button>
                )}
              </>
            )}
          </section>
        </>
      )}

      <Separator />

      <section className="space-y-3">
        <header>
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Review history
          </h2>
        </header>
        <ReviewHistory batchId={batch.batchId} />
      </section>

      <Separator />

      <section className="space-y-4">
        <header className="space-y-0.5">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Pricing
          </h2>
          <p className="text-xs text-muted-foreground">
            {isAdmin ? "What learners pay." : "Set by an admin."}
          </p>
        </header>

        <RadioGroup
          value={model}
          disabled={!commercialsEditable}
          onValueChange={onModelChange}
          className="flex flex-col gap-3 sm:flex-row sm:gap-4"
        >
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="PAID" id="price-paid" />
            <Label htmlFor="price-paid" className="text-xs font-normal">
              Paid
            </Label>
          </div>
          <div className="flex items-center gap-1.5">
            <RadioGroupItem value="FREE" id="price-free" />
            <Label htmlFor="price-free" className="text-xs font-normal">
              Free
            </Label>
          </div>
        </RadioGroup>

        {model === "PAID" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-medium">
                Price<span className="ml-0.5 text-destructive">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                min={0}
                step="0.01"
                className="h-9"
                placeholder="999"
                value={priceText}
                aria-invalid={priceError !== null}
                disabled={!commercialsEditable}
                onChange={(e) => onPriceChange(e.target.value)}
              />
              {priceError !== null && <FieldError message={priceError} />}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compare" className="text-xs font-medium">
                Compare at
              </Label>
              <Input
                id="compare"
                type="number"
                min={0}
                step="0.01"
                className="h-9"
                placeholder="1499 (optional)"
                value={compareText}
                aria-invalid={compareError !== null}
                disabled={!commercialsEditable}
                onChange={(e) => onCompareChange(e.target.value)}
              />
              {compareError !== null ? (
                <FieldError message={compareError} />
              ) : (
                <p className="text-xs text-muted-foreground">
                  The struck-through price. Leave it empty for no discount.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currency" className="text-xs font-medium">
                Currency
              </Label>
              <Input
                id="currency"
                className="h-9"
                defaultValue={batch.currency}
                disabled={!commercialsEditable}
                onChange={(e) => commit({ currency: e.target.value })}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Learners enrol at no charge. Switch to Paid to set a price.
          </p>
        )}
      </section>

      <Separator />

      <section className="space-y-3">
        <header>
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Visibility
          </h2>
          <p className="text-xs text-muted-foreground">
            Who can find this course.
          </p>
        </header>
        <Select
          value={batch.visibility}
          disabled={!commercialsEditable}
          onValueChange={(value) => commit({ visibility: value })}
        >
          <SelectTrigger className="h-9 w-full sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PUBLIC">Public — listed in the catalogue</SelectItem>
            <SelectItem value="UNLISTED">
              Unlisted — only by direct link
            </SelectItem>
            <SelectItem value="CORPORATE_ONLY">
              Corporate only — assigned organisations
            </SelectItem>
          </SelectContent>
        </Select>
        {batch.publishedAt !== null && batch.visibility !== "PUBLIC" && (
          <p className="text-xs text-muted-foreground">
            This course is published but not public, so it will not appear in the
            catalogue.
          </p>
        )}
      </section>

      <Separator />

      <CourseInstructors
        batchId={batch.batchId}
        canAssign={capabilities.canAssignInstructors && editable}
      />

      <Separator />

      <section className="space-y-3">
        <header>
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Certificate
          </h2>
        </header>

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Label className="text-xs font-medium">
              This course awards a certificate
            </Label>
            <p className="text-xs text-muted-foreground">
              {isAdmin
                ? "It cannot be approved until a template is chosen."
                : batch.awardsCertificate
                  ? "An administrator has set this course to award a certificate."
                  : "An administrator decides whether this course awards a certificate."}
            </p>
          </div>
          <Switch
            checked={batch.awardsCertificate}
            disabled={!commercialsEditable}
            onCheckedChange={(checked) =>
              commit({ awardsCertificate: checked })
            }
          />
        </div>

        {batch.awardsCertificate && isAdmin && (
          <CourseCertificateCard
            batchId={batch.batchId}
            currentDesignId={batch.certificateDesignId ?? null}
          />
        )}
      </section>

      <AlertDialog open={freeConfirmOpen} onOpenChange={setFreeConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make this course free?</AlertDialogTitle>
            <AlertDialogDescription>
              The price of {batch.currency} {batch.price} and any compare-at
              price will be cleared, and learners will be able to enrol at no
              charge.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setFreeConfirmOpen(false)}>
              Keep it paid
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                switchToFree();
              }}
            >
              Make it free
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={noChangesOpen} onOpenChange={setNoChangesOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send it back unchanged?</AlertDialogTitle>
            <AlertDialogDescription>
              Nothing about this course has changed since the reviewer asked for
              changes. If you send it back as it is, the review history will
              record that no changes were made.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setNoChangesOpen(false)}>
              Go back and edit
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                setNoChangesOpen(false);
                void sendForReview(true);
              }}
            >
              Send it unchanged
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={publishOpen} onOpenChange={setPublishOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish this course?</AlertDialogTitle>
            <AlertDialogDescription>
              It will appear in the catalogue immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-md border bg-muted/40 p-3 text-xs space-y-1">
            <p>
              <span className="font-medium">Pricing: </span>
              {batch.price === 0
                ? "Free"
                : `${batch.currency} ${batch.price}`}
            </p>
            <p>
              <span className="font-medium">Visibility: </span>
              {batch.visibility === "PUBLIC"
                ? "Public — listed in catalogue"
                : batch.visibility === "UNLISTED"
                  ? "Unlisted — direct link only"
                  : "Corporate only"}
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPublishOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                setPublishOpen(false);
                void act("Published", () => post("publish"));
              }}
            >
              Publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={withdrawOpen} onOpenChange={(open) => {
        setWithdrawOpen(open);
        if (!open) setWithdrawNotes("");
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw submission?</AlertDialogTitle>
            <AlertDialogDescription>
              This will move the course back to Draft. You can re-submit for review at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="withdraw-notes" className="text-sm font-medium">
              Reason <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="withdraw-notes"
              rows={3}
              placeholder="e.g. Need to update the pricing section first."
              value={withdrawNotes}
              onChange={(e) => setWithdrawNotes(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setWithdrawOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                setWithdrawOpen(false);
                const notes = withdrawNotes.trim();
                void act("Withdrawn", () =>
                  post("withdraw-review", notes ? { notes } : {}),
                );
                setWithdrawNotes("");
              }}
            >
              Withdraw
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
