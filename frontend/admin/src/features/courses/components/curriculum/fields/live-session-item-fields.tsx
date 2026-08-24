"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, ExternalLink, Loader2, Radio } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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

const PROVISIONS: BatchLiveProvider[] = ["JITSI", "ZOOM"];

const RECORDS: Record<BatchLiveProvider, boolean> = {
  JITSI: false,
  ZOOM: true,
  GOOGLE_MEET: false,
  YOUTUBE_LIVE: false,
  CUSTOM_URL: false,
};

const PROVIDER_LABEL: Record<BatchLiveProvider, string> = {
  JITSI: "Jitsi — a room is created for you",
  ZOOM: "Zoom — needs a connected account",
  GOOGLE_MEET: "Google Meet — paste a link",
  YOUTUBE_LIVE: "YouTube Live — paste a link",
  CUSTOM_URL: "Something else — paste a link",
};

export function LiveSessionItemFields({
  batchId,
  lesson,
  editable,
  commit,
}: ItemFieldsProps) {
  const [session, setSession] = useState<BatchSession | null>(null);
  const [provider, setProvider] = useState<BatchLiveProvider>("JITSI");
  const [autoRecord, setAutoRecord] = useState(false);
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

  const provisions = PROVISIONS.includes(provider);
  const records = RECORDS[provider];

  async function schedule() {
    setBusy(true);
    try {
      const { data } = await apiClient.post<BatchSession>(
        `/batches/${batchId}/sessions`,
        {
          title: lesson.title,
          type: "LIVE",
          liveProvider: provider,
          autoRecord,
          ...(provisions ? {} : { joinUrl }),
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
            {session.liveProvider} ·{" "}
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
            {session.autoRecord
              ? "This class records automatically."
              : "This class is not recorded automatically — upload a recording afterwards."}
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
        <Label className="text-xs font-medium">How it runs</Label>
        <Select
          value={provider}
          disabled={!editable}
          onValueChange={(value) => {
            const next = value as BatchLiveProvider;
            setProvider(next);
            if (!RECORDS[next]) setAutoRecord(false);
          }}
        >
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PROVIDER_LABEL) as BatchLiveProvider[]).map(
              (option) => (
                <SelectItem key={option} value={option}>
                  {PROVIDER_LABEL[option]}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>

        {!records && (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" />
            {provider === "JITSI"
              ? "Jitsi cannot record without extra server infrastructure we do not run. Upload a recording afterwards instead."
              : "This provider does not record for you. Upload a recording afterwards instead."}
          </p>
        )}
      </div>

      {!provisions && (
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

      {records && (
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Label className="text-xs font-medium">Record automatically</Label>
            <p className="text-xs text-muted-foreground">
              Attaches after the class ends.
            </p>
          </div>
          <Switch
            checked={autoRecord}
            disabled={!editable}
            onCheckedChange={setAutoRecord}
          />
        </div>
      )}

      <Button
        className="h-9"
        disabled={
          !editable || busy || !startsAt || !endsAt ||
          (!provisions && joinUrl.trim() === "")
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
