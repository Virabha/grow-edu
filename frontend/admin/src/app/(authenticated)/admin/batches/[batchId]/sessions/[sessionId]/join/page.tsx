"use client";

import { use, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  LoaderCircle,
  LogOut,
  Radio,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { batchesApi } from "@/features/batches/api/batches.api";
import { HostedMeetingRoom } from "@/features/batches/components/hosted-meeting-room";
import { authenticatedMeetingUrl } from "@/features/batches/lib/session-join";
import type { BatchSessionJoin } from "@/features/batches/types";
import { getApiError } from "@/lib/api/errors";

interface JoinSessionPageProps {
  params: Promise<{ batchId: string; sessionId: string }>;
}

export default function JoinSessionPage({ params }: JoinSessionPageProps) {
  const { batchId, sessionId } = use(params);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [join, setJoin] = useState<BatchSessionJoin | null>(null);
  const [attempt, setAttempt] = useState(0);

  const launch = useCallback(async () => {
    setError(null);
    setJoin(null);

    try {
      const response = await batchesApi.joinSession(batchId, sessionId);

      if (response.jitsi) {
        if (!response.moderator || !response.token) {
          throw new Error("Host access could not be verified for this class");
        }
        if (!response.autoRecord) {
          throw new Error(
            "Automatic recording is not enabled for this classroom",
          );
        }
        setJoin(response);
        return;
      }

      if (response.token) {
        throw new Error("The hosted classroom configuration is incomplete");
      }

      window.location.replace(authenticatedMeetingUrl(response));
    } catch (cause) {
      setError(
        getApiError(cause, "Could not open this class right now").message,
      );
    }
  }, [batchId, sessionId]);

  useEffect(() => {
    void launch();
  }, [attempt, launch]);

  const leaveClassroom = useCallback(() => {
    router.replace(`/admin/batches/${encodeURIComponent(batchId)}`);
  }, [batchId, router]);

  if (join?.jitsi && join.token) {
    return (
      <main className="fixed inset-0 z-[100] flex min-h-0 flex-col bg-zinc-950">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-zinc-950 px-3 text-white sm:h-14 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Hosted classroom</p>
              <p className="hidden text-xs text-zinc-400 sm:block">
                You are signed in as the host
              </p>
            </div>
            {join.autoRecord && (
              <span className="hidden items-center gap-1.5 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-300 md:inline-flex">
                <Radio className="size-3.5" />
                Automatic recording
              </span>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={leaveClassroom}
          >
            <LogOut />
            Leave
          </Button>
        </header>
        <HostedMeetingRoom
          metadata={join.jitsi}
          token={join.token}
          recordAutomatically={join.moderator && join.autoRecord}
          onLeave={leaveClassroom}
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            {error ? (
              <ShieldCheck className="size-6" />
            ) : (
              <LoaderCircle className="size-6 animate-spin" />
            )}
          </div>
          <CardTitle>
            {error ? "Class could not be opened" : "Opening your class"}
          </CardTitle>
          <CardDescription>
            {error
              ? error
              : "Signing you in as the class host and preparing the classroom."}
          </CardDescription>
        </CardHeader>
        {error && (
          <CardContent className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft />
              Go back
            </Button>
            <Button onClick={() => setAttempt((value) => value + 1)}>
              <RefreshCw />
              Try again
            </Button>
          </CardContent>
        )}
      </Card>
    </main>
  );
}
