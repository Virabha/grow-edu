"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatchSession } from "@/lib/hooks/use-batches";
import type { VideoPlayerProps } from "@/components/player/video-player";

const VideoPlayer = dynamic(
  () => import("@/components/player/video-player"),
  {
    ssr: false,
    loading: () => (
      <div className="aspect-video w-full animate-pulse bg-black/60" />
    ),
  },
) as ComponentType<VideoPlayerProps>;

export function RecordingPlayer({
  batchId,
  sessionId,
  onClose,
}: {
  batchId: string;
  sessionId: string;
  onClose: () => void;
}) {
  const { data: session, isLoading } = useBatchSession(batchId, sessionId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-background/20 bg-[var(--canvas-deeper)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-background/15 px-4 py-3">
          <h3 className="font-display line-clamp-1 text-sm font-medium text-background">
            {session?.title ?? "Loading…"}
          </h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={onClose}
            className="text-background/80 hover:bg-background/10 hover:text-background"
          >
            Close
          </Button>
        </div>
        <div className="w-full bg-black">
          {isLoading ? (
            <Skeleton className="aspect-video h-full w-full" />
          ) : session?.playbackUrl ? (
            <VideoPlayer src={session.playbackUrl} className="rounded-none" />
          ) : (
            <div className="flex aspect-video items-center justify-center text-sm text-white/60">
              Playback unavailable.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
