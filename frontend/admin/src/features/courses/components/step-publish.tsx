"use client";

import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Loader2, Rocket, Send } from "lucide-react";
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
import { courseNotReadyToastMessage } from "../lib/course-not-ready";
import {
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
  const { data: readiness } = useCourseReadiness(batch.batchId);

  const isAdmin = capabilities.canEditCommercials;
  const commercialsEditable = editable && isAdmin;
  const canSendForReview =
    readiness === undefined || readiness.submittable === true;

  const commit = useCallback(
    (patch: Record<string, unknown>) => {
      applyLocally(patch as Partial<Batch>);
      autosave.set(patch);
    },
    [applyLocally, autosave],
  );

  async function act(label: string, run: () => Promise<Batch>) {
    setWorking(label);
    try {
      autosave.flush();
      onBatchChanged(await run());
      void qc.invalidateQueries({ queryKey: queryKeys.batches.all() });
      toast.success(label);
    } catch (error) {
      const api = getApiError(error, `Could not ${label.toLowerCase()}`);
      toast.error(courseNotReadyToastMessage(error, api.message));
    } finally {
      setWorking(null);
    }
  }

  const post = (path: string, body: Record<string, unknown> = {}) =>
    apiClient
      .post<Batch>(`/admin/courses/${batch.batchId}/${path}`, body)
      .then((r) => r.data);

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
          {mode !== "review" &&
            (batch.reviewState === "DRAFT" ||
              batch.reviewState === "CHANGES_REQUESTED") && (
            <Button
              className="h-9 w-full sm:w-auto"
              disabled={working !== null || !canSendForReview}
              title={
                canSendForReview
                  ? undefined
                  : "Finish the checklist items before sending for review"
              }
              onClick={() =>
                act("Sent for review", () => post("submit-for-review"))
              }
            >
              {working === "Sent for review" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Send />
              )}
              Send for review
            </Button>
          )}

          {mode !== "review" && batch.reviewState === "PENDING_REVIEW" && (
            <Button
              variant="outline"
              className="h-9 w-full sm:w-auto"
              disabled={working !== null}
              onClick={() => setWithdrawOpen(true)}
            >
              Withdraw submission
            </Button>
          )}

          {batch.reviewState === "APPROVED" && !batch.publishedAt && isAdmin && (
            <Button
              className="h-9 w-full sm:w-auto"
              disabled={working !== null}
              onClick={() => setPublishOpen(true)}
            >
              <Rocket />
              Publish now
            </Button>
          )}
        </div>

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
          value={batch.price === 0 ? "FREE" : "PAID"}
          disabled={!commercialsEditable}
          onValueChange={(value) =>
            commit(value === "FREE" ? { price: 0 } : { price: 999 })
          }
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

        {batch.price !== 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-medium">
                Price
              </Label>
              <Input
                id="price"
                type="number"
                min={0}
                className="h-9"
                defaultValue={batch.price}
                disabled={!commercialsEditable}
                onChange={(e) => commit({ price: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compare" className="text-xs font-medium">
                Compare at
              </Label>
              <Input
                id="compare"
                type="number"
                min={0}
                className="h-9"
                defaultValue={batch.compareAtPrice ?? ""}
                disabled={!commercialsEditable}
                onChange={(e) =>
                  commit({
                    compareAtPrice:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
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

      {isAdmin && batch.reviewState === "APPROVED" && (
        <>
          <Separator />
          <section className="space-y-3">
            <header>
              <h2 className="text-sm font-medium tracking-tight text-foreground">
                Schedule launch
              </h2>
              <p className="text-xs text-muted-foreground">
                {batch.scheduledPublishAt
                  ? `Goes live ${new Date(batch.scheduledPublishAt).toLocaleString()}.`
                  : "Publish later instead of now."}
              </p>
            </header>

            {batch.scheduledPublishAt ? (
              <Button
                variant="outline"
                className="h-9 w-full sm:w-auto"
                disabled={working !== null}
                onClick={() =>
                  act("Schedule cancelled", () =>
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
                  disabled={working !== null || !publishAt}
                  onClick={() =>
                    act("Scheduled", () =>
                      post("schedule-publication", {
                        publishAt: publishAt!.toISOString(),
                      }),
                    )
                  }
                >
                  <CalendarClock />
                  Schedule
                </Button>
              </div>
            )}
          </section>
        </>
      )}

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
