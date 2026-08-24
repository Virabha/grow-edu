"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ExternalLink, Loader2, Radio } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import type {
  BatchLiveProvider,
  BatchSession,
} from "@/features/batches/types";
import type { ItemFieldsProps } from "./shared";

const HOSTED_MEETING: BatchLiveProvider = "JITSI";
const LIVE_STREAM: BatchLiveProvider = "YOUTUBE_LIVE";

function liveFormatLabel(provider: BatchLiveProvider | null): string {
  return provider === LIVE_STREAM ? "Live stream" : "Hosted meeting";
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
  const [startsAt, setStartsAt] = useState<Date | undefined>();
  const [endsAt, setEndsAt] = useState<Date | undefined>();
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
            <a
              href={session.joinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <ExternalLink className="size-3" />
              Join link
            </a>
          )}
          <p className="text-muted-foreground">
            {session.recordingVideoId
              ? "The recording is attached to this lesson."
              : session.autoRecord
                ? "The recording will attach to this lesson after the class ends."
                : "The recording will appear here when the hosted recorder finishes."}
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

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Live format</Label>
        <Select
          value={provider}
          disabled={!editable}
          onValueChange={(value) => setProvider(value as BatchLiveProvider)}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={HOSTED_MEETING}>
              Hosted meeting — private room created for you
            </SelectItem>
            <SelectItem value={LIVE_STREAM}>
              Live stream — broadcast using your stream link
            </SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {isHostedMeeting
            ? "The platform creates the room and requests recording automatically. The attached recording stays with this lesson when the batch becomes a completed course."
            : "Paste the learner-facing broadcast URL. The stream recording stays organized with this batch once attached."}
        </p>
      </div>

      {!isHostedMeeting && (
        <div className="space-y-1.5">
          <Label htmlFor="join-url" className="text-xs font-medium">
            Join link
          </Label>
          <Input
            id="join-url"
            value={joinUrl}
            disabled={!editable}
            className="h-9"
            placeholder="https://…"
            onChange={(e) => setJoinUrl(e.target.value)}
          />
        </div>
      )}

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

      <Button
        className="h-9"
        disabled={
          !editable || busy || !startsAt || !endsAt ||
          (!isHostedMeeting && joinUrl.trim() === "")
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
