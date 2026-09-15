"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      className="overflow-hidden bg-zinc-950"
      label={session?.title ?? "Recording"}
    >
      <DialogHeader className="flex-row items-center justify-between space-y-0 border-b border-background/15 p-4 pb-3">
        <DialogTitle className="font-display line-clamp-1 text-sm font-medium text-background">
          {session?.title ?? "Loading…"}
        </DialogTitle>
        <Button
          size="sm"
          variant="ghost"
          onClick={onClose}
          className="text-background/80 hover:bg-background/10 hover:text-background"
        >
          Close
        </Button>
      </DialogHeader>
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
    </Dialog>
  );
}
