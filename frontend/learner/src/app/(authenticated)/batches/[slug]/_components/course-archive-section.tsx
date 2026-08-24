"use client";

import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { Archive, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { VideoPlayerProps } from "@/components/player/video-player";
import { batchesApi, type ArchivedRecording } from "@/lib/api/services/batches";

const VideoPlayer = dynamic(() => import("@/components/player/video-player"), {
  ssr: false,
  loading: () => <div className="aspect-video w-full animate-pulse bg-black/60" />,
}) as ComponentType<VideoPlayerProps>;

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function formatDate(value: string | null): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function CourseArchiveSection({ batchId }: { batchId: string }) {
  const [playing, setPlaying] = useState<ArchivedRecording | null>(null);

  const { data: archive = [], isLoading } = useQuery({
    queryKey: ["batch-recording-archive", batchId],
    queryFn: () => batchesApi.listRecordingArchive(batchId),
    staleTime: 60_000,
  });

  const grouped = useMemo(() => {
    const byBatch = new Map<
      string,
      { batchId: string; batchTitle: string; sessions: ArchivedRecording[] }
    >();
    for (const item of archive) {
      if (item.isCurrentBatch) continue;
      const bucket = byBatch.get(item.batchId);
      if (bucket) bucket.sessions.push(item);
      else
        byBatch.set(item.batchId, {
          batchId: item.batchId,
          batchTitle: item.batchTitle,
          sessions: [item],
        });
    }
    return [...byBatch.values()];
  }, [archive]);

  const { data: playback, isLoading: playbackLoading } = useQuery({
    queryKey: ["archived-playback", playing?.sessionId],
    queryFn: () => batchesApi.archivedPlayback(playing!.sessionId),
    enabled: Boolean(playing),
  });

  if (isLoading) {
    return <Skeleton className="h-24 w-full rounded-xl" />;
  }
  if (grouped.length === 0) return null;

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center gap-2">
        <Archive className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">From earlier batches of this course</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Your enrolment includes the recorded classes from previous cohorts.
      </p>

      <div className="space-y-6">
        {grouped.map((group) => (
          <div key={group.batchId}>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {group.batchTitle}
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {group.sessions.map((session) => (
                <li
                  key={session.sessionId}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{session.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        formatDate(session.scheduledStartAt),
                        formatDuration(session.recordingDurationSeconds),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPlaying(session)}
                  >
                    <Play className="size-3.5" />
                    Watch
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {playing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 p-4 backdrop-blur-sm"
          onClick={() => setPlaying(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-background/20 bg-[var(--canvas-deeper)] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-background/15 px-4 py-3">
              <h3 className="font-display line-clamp-1 text-sm font-medium text-background">
                {playing.title}
              </h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPlaying(null)}
                className="text-background/80 hover:bg-background/10 hover:text-background"
              >
                Close
              </Button>
            </div>
            <div className="w-full bg-black">
              {playbackLoading ? (
                <Skeleton className="aspect-video h-full w-full" />
              ) : playback?.playbackUrl ? (
                <VideoPlayer src={playback.playbackUrl} className="rounded-none" />
              ) : (
                <div className="flex aspect-video items-center justify-center text-sm text-white/60">
                  Playback unavailable.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
