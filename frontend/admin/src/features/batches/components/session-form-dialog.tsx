"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Link2, RadioTower, RotateCcw, Video } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormSheet } from "@/components/ui/form-sheet";
import { DateTimePicker } from "@/components/ui/date-picker";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import {
  useCreateBatchSession,
  useUpdateBatchSession,
} from "../hooks/use-batches";
import type { BatchSession, BatchSubject } from "../types";
import { getNextLiveSessionSlot } from "../lib/session-schedule";
import { isValidHttpsMeetingUrl } from "../lib/session-join";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const FIELD_CLS = "h-9 text-sm";
const LABEL_CLS = "text-xs font-medium";

const schema = z
  .object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    type: z.enum(["LIVE", "RECORDING"]),
    subjectId: z.string().optional(),
    liveProvider: z
      .enum(["GOOGLE_MEET", "ZOOM", "JITSI", "YOUTUBE_LIVE", "CUSTOM_URL"])
      .optional(),
    joinUrl: z.string().optional(),
    meetingId: z.string().optional(),
    meetingPasscode: z.string().optional(),
    scheduledStartAt: z.string().optional(),
    scheduledEndAt: z.string().optional(),
    recordingVideoId: z.string().optional(),
    recordingDurationSeconds: z.coerce.number().int().min(0).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "LIVE") {
      if (!v.scheduledStartAt)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["scheduledStartAt"],
          message: "Required",
        });
      if (!v.scheduledEndAt)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["scheduledEndAt"],
          message: "Required",
        });
      if (
        v.scheduledStartAt &&
        v.scheduledEndAt &&
        new Date(v.scheduledEndAt) <= new Date(v.scheduledStartAt)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["scheduledEndAt"],
          message: "End must be after start",
        });
      }
      if (!v.liveProvider)
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["liveProvider"],
          message: "Pick a provider",
        });
      if (v.liveProvider && v.liveProvider !== "JITSI" && !v.joinUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["joinUrl"],
          message: "Required for this provider",
        });
      } else if (
        v.liveProvider &&
        v.liveProvider !== "JITSI" &&
        v.joinUrl &&
        !isValidHttpsMeetingUrl(v.joinUrl.trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["joinUrl"],
          message: "Enter a valid HTTPS URL",
        });
      }
    }
    if (v.type === "RECORDING" && !v.recordingVideoId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recordingVideoId"],
        message: "Bunny Stream video ID required",
      });
    }
  });

type Values = z.infer<typeof schema>;

const defaults: Values = {
  title: "",
  description: "",
  type: "LIVE",
  subjectId: "",
  liveProvider: "JITSI",
  joinUrl: "",
  meetingId: "",
  meetingPasscode: "",
  scheduledStartAt: "",
  scheduledEndAt: "",
  recordingVideoId: "",
  recordingDurationSeconds: undefined,
};

type SupportedLiveProvider = "JITSI" | "YOUTUBE_LIVE" | "CUSTOM_URL";

const LIVE_FORMATS: Array<{
  value: SupportedLiveProvider;
  title: string;
  description: string;
  icon: typeof Video;
}> = [
  {
    value: "JITSI",
    title: "Groedu classroom",
    description:
      "A private room is created inside Groedu and starts recording when the host joins.",
    icon: Video,
  },
  {
    value: "YOUTUBE_LIVE",
    title: "Live stream",
    description: "Students watch using the broadcast link you provide.",
    icon: RadioTower,
  },
  {
    value: "CUSTOM_URL",
    title: "External meeting link",
    description:
      "Use a secure meeting link. Recording stays with that provider and is not attached automatically.",
    icon: Link2,
  },
];

function newSessionDefaults({
  defaultType,
  defaultProvider,
  liveOnly,
}: {
  defaultType?: "LIVE" | "RECORDING";
  defaultProvider?: SupportedLiveProvider;
  liveOnly?: boolean;
}): Values {
  const type = liveOnly ? "LIVE" : (defaultType ?? "LIVE");
  const slot = getNextLiveSessionSlot();

  return {
    ...defaults,
    type,
    liveProvider: defaultProvider ?? "JITSI",
    scheduledStartAt: type === "LIVE" ? slot.startsAt.toISOString() : "",
    scheduledEndAt: type === "LIVE" ? slot.endsAt.toISOString() : "",
  };
}

function parseOptionalDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function SessionFormDialog(props: {
  batchId: string;
  subjects: BatchSubject[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session?: BatchSession | null;
  defaultType?: "LIVE" | "RECORDING";
  defaultProvider?: SupportedLiveProvider;
  liveOnly?: boolean;
}) {
  const {
    batchId,
    subjects,
    open,
    onOpenChange,
    session,
    defaultType,
    defaultProvider,
    liveOnly,
  } = props;
  const isEditing = !!session;
  const create = useCreateBatchSession(batchId);
  const update = useUpdateBatchSession(batchId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: newSessionDefaults({
      defaultType,
      defaultProvider,
      liveOnly,
    }),
  });
  const type = form.watch("type");
  const provider = form.watch("liveProvider");
  const isLegacyProvider =
    !!provider && !LIVE_FORMATS.some((format) => format.value === provider);

  useEffect(() => {
    if (!open) return;
    if (session) {
      form.reset({
        title: session.title,
        description: session.description ?? "",
        type: session.type,
        subjectId: session.subjectId ?? "",
        liveProvider: session.liveProvider ?? undefined,
        joinUrl: session.joinUrl ?? "",
        meetingId: session.meetingId ?? "",
        meetingPasscode: session.meetingPasscode ?? "",
        scheduledStartAt: session.scheduledStartAt ?? "",
        scheduledEndAt: session.scheduledEndAt ?? "",
        recordingVideoId: session.recordingVideoId ?? "",
        recordingDurationSeconds: session.recordingDurationSeconds ?? undefined,
      });
    } else {
      form.reset(
        newSessionDefaults({ defaultType, defaultProvider, liveOnly }),
      );
    }
  }, [open, session, defaultType, defaultProvider, liveOnly, form]);

  function useNextSlot() {
    const slot = getNextLiveSessionSlot();
    form.setValue("scheduledStartAt", slot.startsAt.toISOString(), {
      shouldDirty: true,
      shouldValidate: true,
    });
    form.setValue("scheduledEndAt", slot.endsAt.toISOString(), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  const isPending = create.isLoading || update.isLoading;

  async function onSubmit(values: Values) {
    try {
      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        type: values.type,
        subjectId: values.subjectId?.trim() || undefined,
        ...(values.type === "LIVE"
          ? {
              liveProvider: values.liveProvider,
              autoRecord: values.liveProvider === "JITSI",
              ...(values.liveProvider === "JITSI"
                ? {}
                : { joinUrl: values.joinUrl?.trim() || undefined }),
              scheduledStartAt: values.scheduledStartAt
                ? new Date(values.scheduledStartAt).toISOString()
                : undefined,
              scheduledEndAt: values.scheduledEndAt
                ? new Date(values.scheduledEndAt).toISOString()
                : undefined,
            }
          : {
              recordingVideoId: values.recordingVideoId?.trim() || undefined,
              recordingDurationSeconds: values.recordingDurationSeconds,
            }),
      };
      if (isEditing && session) {
        await update.mutateAsync({ sessionId: session.sessionId, dto: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (err) {
      const apiError = getApiError(err);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={
        type === "LIVE"
          ? isEditing
            ? "Edit live class"
            : "Schedule a live class"
          : isEditing
            ? "Edit recording"
            : "Add a recording"
      }
      description={
        type === "LIVE"
          ? "Schedule a live class for enrolled students."
          : "Attach a Bunny Stream recording."
      }
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={
        isEditing
          ? "Save changes"
          : type === "LIVE"
            ? "Schedule class"
            : "Add recording"
      }
      submitting={isPending}
    >
      <Form {...form}>
        <div className="space-y-2.5">
          <div
            className={cn(
              "grid grid-cols-1 gap-2",
              !liveOnly && "sm:grid-cols-2",
            )}
          >
            {!liveOnly && (
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Type</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (
                          value === "LIVE" &&
                          (!form.getValues("scheduledStartAt") ||
                            !form.getValues("scheduledEndAt"))
                        ) {
                          useNextSlot();
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className={FIELD_CLS}>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="LIVE">Live class</SelectItem>
                        <SelectItem value="RECORDING">Recording</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Subject</FormLabel>
                  <Select
                    value={field.value || "_none"}
                    onValueChange={(v) =>
                      field.onChange(v === "_none" ? "" : v)
                    }
                  >
                    <FormControl>
                      <SelectTrigger className={FIELD_CLS}>
                        <SelectValue placeholder="—" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="_none">— None —</SelectItem>
                      {subjects.map((s) => (
                        <SelectItem key={s.subjectId} value={s.subjectId}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Title</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className={FIELD_CLS}
                    placeholder="Kinematics — Chapter 1"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Description</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={2}
                    className="min-h-[56px] text-xs"
                    placeholder="Optional notes"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {type === "LIVE" ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className={LABEL_CLS}>Date and time</p>
                    <p className="text-xs text-muted-foreground">
                      New classes start at the next 15-minute slot and last one
                      hour.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={useNextSlot}
                  >
                    <RotateCcw />
                    Use next slot
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="scheduledStartAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={LABEL_CLS}>Start</FormLabel>
                        <FormControl>
                          <DateTimePicker
                            value={parseOptionalDate(field.value)}
                            onChange={(date) =>
                              field.onChange(date ? date.toISOString() : "")
                            }
                            placeholder="Start time"
                            className={FIELD_CLS}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="scheduledEndAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={LABEL_CLS}>End</FormLabel>
                        <FormControl>
                          <DateTimePicker
                            value={parseOptionalDate(field.value)}
                            onChange={(date) =>
                              field.onChange(date ? date.toISOString() : "")
                            }
                            placeholder="End time"
                            className={FIELD_CLS}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="liveProvider"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Live format</FormLabel>
                    <FormControl>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {LIVE_FORMATS.map((format) => {
                          const Icon = format.icon;
                          const selected = field.value === format.value;

                          return (
                            <button
                              key={format.value}
                              type="button"
                              aria-pressed={selected}
                              disabled={isEditing}
                              className={cn(
                                "relative flex min-h-24 items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70",
                                selected
                                  ? "border-primary bg-primary/[0.06]"
                                  : "border-border bg-background",
                              )}
                              onClick={() => field.onChange(format.value)}
                            >
                              <span className="rounded-md bg-muted p-2 text-foreground">
                                <Icon className="size-4" />
                              </span>
                              <span className="space-y-1">
                                <span className="block text-sm font-medium">
                                  {format.title}
                                </span>
                                <span className="block text-xs leading-4 text-muted-foreground">
                                  {format.description}
                                </span>
                              </span>
                              {selected && (
                                <Check className="absolute right-2 top-2 size-4 text-primary" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </FormControl>
                    {isLegacyProvider && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        This older class format cannot be edited. Cancel it and
                        schedule a supported live format instead.
                      </p>
                    )}
                    {isEditing && !isLegacyProvider && (
                      <p className="text-xs text-muted-foreground">
                        To change the live format, cancel this class and
                        schedule a new one.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {provider !== "JITSI" && (
                <FormField
                  control={form.control}
                  name="joinUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={LABEL_CLS}>
                        {provider === "YOUTUBE_LIVE"
                          ? "Stream URL"
                          : "Meeting URL"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          className={FIELD_CLS}
                          placeholder={
                            provider === "YOUTUBE_LIVE"
                              ? "https://youtube.com/live/…"
                              : "https://meet.example.com/room"
                          }
                        />
                      </FormControl>
                      {provider === "CUSTOM_URL" && (
                        <p className="text-xs leading-4 text-muted-foreground">
                          Recording is managed by that meeting service and is
                          not attached to Groedu automatically.
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="recordingVideoId"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel className={LABEL_CLS}>
                      Bunny Stream video ID
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className={FIELD_CLS}
                        placeholder="e.g. f3a1e7e0-1234-…"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recordingDurationSeconds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Duration (s)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        {...field}
                        value={field.value ?? ""}
                        className={FIELD_CLS}
                        placeholder="3600"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
        </div>
      </Form>
    </FormSheet>
  );
}
