"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { playerApi, type PositionUpdate } from "@/lib/api/services/player";
import type { VideoPlayerHandle } from "./player-types";

export type { VideoPlayerHandle };

export interface VideoPlayerProps {
  src: string;
  batchId?: string;
  lessonId?: string;
  className?: string;
}

const FLUSH_INTERVAL_MS = 15_000;
const MIN_RESUME_SECONDS = 5;
const BUNNY_ORIGINS = ["mediadelivery.net", "bunnycdn.com"];

interface BunnyEventData {
  context: string;
  event?: string;
  currentTime?: number;
}

function postToPlayer(iframe: HTMLIFrameElement, method: string, value?: unknown): void {
  const msg: Record<string, unknown> = {
    context: "player.js",
    version: "0.0.4",
    method,
  };
  if (value !== undefined) msg.value = value;
  iframe.contentWindow?.postMessage(JSON.stringify(msg), "*");
}

function parseBunnyEvent(
  event: MessageEvent,
  targetWindow: Window | null,
): BunnyEventData | null {
  if (event.source !== targetWindow) return null;
  const originOk = BUNNY_ORIGINS.some((o) => event.origin.includes(o));
  if (!originOk) return null;
  try {
    const raw: unknown =
      typeof event.data === "string" ? JSON.parse(event.data) : event.data;
    if (typeof raw !== "object" || raw === null) return null;
    const data = raw as Record<string, unknown>;
    if (data.context !== "player.js") return null;
    return {
      context: "player.js",
      event: typeof data.event === "string" ? data.event : undefined,
      currentTime:
        typeof data.currentTime === "number" ? data.currentTime : undefined,
    };
  } catch {
    return null;
  }
}

const VideoPlayer = forwardRef<VideoPlayerHandle, VideoPlayerProps>(
  function VideoPlayer({ src, batchId, lessonId, className }, ref) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const currentTimeRef = useRef<number>(0);
    const readyRef = useRef<boolean>(false);
    const resumePositionRef = useRef<number | null>(null);

    useImperativeHandle(ref, () => ({
      seek: (seconds: number) => {
        const iframe = iframeRef.current;
        if (!iframe) return;
        postToPlayer(iframe, "setCurrentTime", seconds);
        currentTimeRef.current = seconds;
      },
    }));

    const flushPosition = useCallback(() => {
      if (!batchId || !lessonId) return;
      const pos = currentTimeRef.current;
      if (pos < MIN_RESUME_SECONDS) return;
      const update: PositionUpdate = {
        lessonId,
        positionSeconds: Math.floor(pos),
        recordedAt: new Date().toISOString(),
      };
      playerApi.recordPositions(batchId, [update]).catch(() => undefined);
    }, [batchId, lessonId]);

    useEffect(() => {
      if (!batchId || !lessonId) return;
      playerApi
        .getPosition(batchId, lessonId)
        .then((position) => {
          if (position !== null && position.positionSeconds > MIN_RESUME_SECONDS) {
            resumePositionRef.current = position.positionSeconds;
            if (readyRef.current && iframeRef.current) {
              postToPlayer(
                iframeRef.current,
                "setCurrentTime",
                position.positionSeconds,
              );
            }
          }
        })
        .catch(() => undefined);
    }, [batchId, lessonId]);

    useEffect(() => {
      const iframe = iframeRef.current;
      if (!iframe) return;

      readyRef.current = false;
      currentTimeRef.current = 0;

      const onMessage = (event: MessageEvent) => {
        const parsed = parseBunnyEvent(event, iframe.contentWindow);
        if (!parsed) return;

        if (parsed.event === "ready" && !readyRef.current) {
          readyRef.current = true;
          postToPlayer(iframe, "addEventListener", "timeupdate");
          const resumeAt = resumePositionRef.current;
          if (resumeAt !== null && resumeAt > MIN_RESUME_SECONDS) {
            postToPlayer(iframe, "setCurrentTime", resumeAt);
          }
        }

        if (parsed.event === "timeupdate" && parsed.currentTime !== undefined) {
          currentTimeRef.current = parsed.currentTime;
        }
      };

      window.addEventListener("message", onMessage);
      const flushInterval = setInterval(flushPosition, FLUSH_INTERVAL_MS);

      return () => {
        readyRef.current = false;
        window.removeEventListener("message", onMessage);
        clearInterval(flushInterval);
        flushPosition();
      };
    }, [src, flushPosition]);

    const handleLoad = () => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      postToPlayer(iframe, "addEventListener", "ready");
    };

    const embedSrc = src.includes("?")
      ? `${src}&preload=true&responsive=true`
      : `${src}?preload=true&responsive=true`;

    return (
      <div
        className={`relative aspect-video overflow-hidden bg-black${className ? ` ${className}` : ""}`}
      >
        <iframe
          ref={iframeRef}
          src={embedSrc}
          onLoad={handleLoad}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin"
        />
      </div>
    );
  },
);

VideoPlayer.displayName = "VideoPlayer";

export default VideoPlayer;
