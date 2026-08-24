"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  ExternalLink,
  Link2,
  Loader2,
  Radio,
  RadioTower,
  RotateCcw,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { getNextLiveSessionSlot } from "@/features/batches/lib/session-schedule";
import {
  isValidHttpsMeetingUrl,
  staffSessionJoinHref,
} from "@/features/batches/lib/session-join";
import type {
  BatchLiveProvider,
  BatchSession,
} from "@/features/batches/types";
import type { ItemFieldsProps } from "./shared";

const HOSTED_MEETING: BatchLiveProvider = "JITSI";
const LIVE_STREAM: BatchLiveProvider = "YOUTUBE_LIVE";
const EXTERNAL_MEETING: BatchLiveProvider = "CUSTOM_URL";

const LIVE_FORMATS = [
  {
    value: HOSTED_MEETING,
    title: "Groedu classroom",
    description: "Private classroom that starts recording when the host joins.",
    icon: Video,
  },
  {
    value: LIVE_STREAM,
    title: "Live stream",
    description: "Broadcast to learners using your stream link.",
    icon: RadioTower,
  },
  {
    value: EXTERNAL_MEETING,
    title: "External meeting link",
    description:
      "Use a secure meeting link. Recording stays with that provider and is not attached automatically.",
    icon: Link2,
  },
] as const;

function liveFormatLabel(provider: BatchLiveProvider | null): string {
  if (provider === LIVE_STREAM) return "Live stream";
  if (provider === EXTERNAL_MEETING) return "External meeting";
  return "Groedu classroom";
}

export function LiveSessionItemFields({
  batchId,
  lesson,
  editable,
  commit,
}: ItemFieldsProps) {
  const [session, setSession] = useState<BatchSession | null>(null);
  const [provider, setProvider] =
    useState<BatchLiveProvider>(HOSTED_MEETING);
  const [joinUrl, setJoinUrl] = useState("");
  const [initialSlot] = useState(getNextLiveSessionSlot);
  const [startsAt, setStartsAt] = useState<Date | undefined>(
    initialSlot.startsAt,
  );
  const [endsAt, setEndsAt] = useState<Date | undefined>(
    initialSlot.endsAt,
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!lesson.sessionId) return;
    try {
      const { data } = await apiClient.get<BatchSession[]>(
        `/batches/${batchId}/sessions`,
      );
      setSession(
        data.find((row) => row.sessionId === lesson.sessionId) ?? null,
      );
    } catch {
      setSession(null);
    }
  }, [batchId, lesson.sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const isHostedMeeting = provider === HOSTED_MEETING;
  const needsJoinUrl = !isHostedMeeting;
  const invalidJoinUrl =
    needsJoinUrl &&
    joinUrl.trim() !== "" &&
    !isValidHttpsMeetingUrl(joinUrl.trim());
  const invalidWindow = !!startsAt && !!endsAt && endsAt <= startsAt;

  function useNextSlot() {
    const slot = getNextLiveSessionSlot();
    setStartsAt(slot.startsAt);
    setEndsAt(slot.endsAt);
  }

  async function schedule() {
    setBusy(true);
    try {
      const { data } = await apiClient.post<BatchSession>(
        `/batches/${batchId}/sessions`,
        {
          title: lesson.title,
          type: "LIVE",
          liveProvider: provider,
          autoRecord: isHostedMeeting,
          ...(isHostedMeeting ? {} : { joinUrl }),
          scheduledStartAt: startsAt!.toISOString(),
          scheduledEndAt: endsAt!.toISOString(),
        },
      );
      commit({ sessionId: data.sessionId });
      setSession(data);
      toast.success("Live class scheduled");
    } catch (error) {
      toast.error(
        getApiError(error, "Could not schedule that class").message,
      );
    } finally {
      setBusy(false);
    }
  }

  if (session) {
    return (
      <div className="space-y-2">
        <p className="text-xs font-medium">Live session</p>
        <div className="space-y-1.5 rounded-lg border border-border p-3 text-xs">
          <p className="font-medium">{session.title}</p>
          <p className="text-muted-foreground">
            {liveFormatLabel(session.liveProvider)} ·{" "}
            {session.scheduledStartAt
              ? new Date(session.scheduledStartAt).toLocaleString()
              : "no time set"}
          </p>
          {session.joinUrl && (
            <Link
              href={staffSessionJoinHref(batchId, session.sessionId)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <ExternalLink className="size-3" />
              Start class
            </Link>
          )}
          <p className="text-muted-foreground">
            {session.recordingVideoId
              ? "The recording is attached to this lesson."
              : session.autoRecord
                ? "Recording starts when the host joins and attaches here after class."
                : session.liveProvider === LIVE_STREAM
                  ? "Attach the stream recording here after the class ends."
                  : session.liveProvider === EXTERNAL_MEETING
                    ? "Recording is managed by the external meeting service and is not attached automatically."
                  : "Attach a recording here if the hosted recorder is unavailable."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">Schedule the live class</p>

      {!lesson.sessionId && (
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="size-3 shrink-0" />
          No live session scheduled — this item will show as incomplete.
        </p>
      )}

      <div className="space-y-2">
        <Label className="text-xs font-medium">Live format</Label>
        <div className="grid gap-2 sm:grid-cols-3">
          {LIVE_FORMATS.map((format) => {
            const Icon = format.icon;
            const selected = provider === format.value;

            return (
              <button
                key={format.value}
                type="button"
                aria-pressed={selected}
                disabled={!editable}
                className={cn(
                  "relative flex min-h-24 items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
                  selected
                    ? "border-primary bg-primary/[0.06]"
                    : "border-border bg-background",
                )}
                onClick={() => setProvider(format.value)}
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
      </div>

      {!isHostedMeeting && (
        <div className="space-y-1.5">
          <Label htmlFor="join-url" className="text-xs font-medium">
            {provider === LIVE_STREAM ? "Stream URL" : "Meeting URL"}
          </Label>
          <Input
            id="join-url"
            value={joinUrl}
            disabled={!editable}
            className="h-9"
            placeholder="https://…"
            onChange={(e) => setJoinUrl(e.target.value)}
          />
          {provider === EXTERNAL_MEETING && (
            <p className="text-xs leading-4 text-muted-foreground">
              Recording is managed by that meeting service and is not attached
              to Groedu automatically.
            </p>
          )}
          {invalidJoinUrl && (
            <p role="alert" className="text-xs text-destructive">
              Enter a valid HTTPS URL.
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label className="text-xs font-medium">Date and time</Label>
            <p className="text-xs text-muted-foreground">
              Defaults to the next 15-minute slot for one hour.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!editable}
            onClick={useNextSlot}
          >
            <RotateCcw />
            Use next slot
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="starts-at" className="text-xs font-medium">
              Starts
            </Label>
            <DateTimePicker
              id="starts-at"
              value={startsAt}
              disabled={!editable}
              placeholder="Start time"
              className="h-9"
              onChange={setStartsAt}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ends-at" className="text-xs font-medium">
              Ends
            </Label>
            <DateTimePicker
              id="ends-at"
              value={endsAt}
              disabled={!editable}
              placeholder="End time"
              className="h-9"
              onChange={setEndsAt}
            />
          </div>
        </div>
        {invalidWindow && (
          <p role="alert" className="text-xs text-destructive">
            End time must be after the start time.
          </p>
        )}
      </div>

      <Button
        className="h-9"
        disabled={
          !editable || busy || !startsAt || !endsAt || invalidWindow ||
          (!isHostedMeeting && joinUrl.trim() === "") ||
          invalidJoinUrl
        }
        onClick={schedule}
      >
        {busy ? (
          <Loader2 className="animate-spin" />
        ) : (
          <Radio />
        )}
        Schedule this class
      </Button>
    </div>
  );
}
