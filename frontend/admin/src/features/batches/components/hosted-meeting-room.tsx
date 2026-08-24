"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, LoaderCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BatchSessionJoin } from "../types";

type JitsiMetadata = NonNullable<BatchSessionJoin["jitsi"]>;

interface JitsiExternalApiOptions {
  roomName: string;
  parentNode: HTMLElement;
  jwt: string;
  width: string;
  height: string;
  configOverwrite: {
    disableDeepLinking: boolean;
  };
}

interface JitsiExternalApiInstance {
  addEventListener(
    event: "readyToClose" | "videoConferenceJoined",
    listener: () => void,
  ): void;
  executeCommand(
    command: "startRecording",
    options: { mode: "file"; shouldShare: false },
  ): void;
  dispose(): void;
}

type JitsiExternalApiConstructor = new (
  domain: string,
  options: JitsiExternalApiOptions,
) => JitsiExternalApiInstance;

type JitsiWindow = Window & {
  JitsiMeetExternalAPI?: JitsiExternalApiConstructor;
};

const scriptLoads = new Map<string, Promise<JitsiExternalApiConstructor>>();

function validatedExternalApiUrl(metadata: JitsiMetadata): string {
  const scriptUrl = new URL(metadata.externalApiUrl);
  const localDevelopmentHost =
    scriptUrl.hostname === "localhost" || scriptUrl.hostname === "127.0.0.1";

  if (
    scriptUrl.host !== metadata.domain ||
    (scriptUrl.protocol !== "https:" &&
      !(localDevelopmentHost && scriptUrl.protocol === "http:"))
  ) {
    throw new Error("The Groedu classroom configuration is not valid");
  }

  return scriptUrl.toString();
}

function loadExternalApi(metadata: JitsiMetadata) {
  const source = validatedExternalApiUrl(metadata);
  const existingConstructor = (window as JitsiWindow).JitsiMeetExternalAPI;
  if (existingConstructor) return Promise.resolve(existingConstructor);

  const existingLoad = scriptLoads.get(source);
  if (existingLoad) return existingLoad;

  const load = new Promise<JitsiExternalApiConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.async = true;
    script.dataset.jitsiExternalApi = source;
    script.onload = () => {
      const constructor = (window as JitsiWindow).JitsiMeetExternalAPI;
      if (constructor) {
        resolve(constructor);
        return;
      }
      reject(new Error("The Groedu classroom did not load correctly"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("The Groedu classroom could not be loaded"));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    scriptLoads.delete(source);
    throw error;
  });

  scriptLoads.set(source, load);
  return load;
}

export function HostedMeetingRoom({
  metadata,
  token,
  recordAutomatically,
  onLeave,
}: {
  metadata: JitsiMetadata;
  token: string;
  recordAutomatically: boolean;
  onLeave: () => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const onLeaveRef = useRef(onLeave);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    onLeaveRef.current = onLeave;
  }, [onLeave]);

  useEffect(() => {
    let cancelled = false;
    let meeting: JitsiExternalApiInstance | null = null;
    let recordingRequested = false;

    async function mountMeeting() {
      setError(null);
      setReady(false);
      parentRef.current?.replaceChildren();

      try {
        const Constructor = await loadExternalApi(metadata);
        if (cancelled || !parentRef.current) return;

        meeting = new Constructor(metadata.domain, {
          roomName: metadata.roomName,
          parentNode: parentRef.current,
          jwt: token,
          width: "100%",
          height: "100%",
          configOverwrite: { disableDeepLinking: true },
        });
        meeting.addEventListener("readyToClose", () => onLeaveRef.current());
        if (recordAutomatically) {
          meeting.addEventListener("videoConferenceJoined", () => {
            if (recordingRequested) return;
            try {
              meeting?.executeCommand("startRecording", {
                mode: "file",
                shouldShare: false,
              });
              recordingRequested = true;
            } catch {
              // The provider may already be recording or may reject a duplicate command.
            }
          });
        }
        setReady(true);
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "The Groedu classroom could not be opened",
          );
        }
      }
    }

    void mountMeeting();

    return () => {
      cancelled = true;
      meeting?.dispose();
    };
  }, [attempt, metadata, recordAutomatically, token]);

  return (
    <div className="relative min-h-0 flex-1 bg-black">
      <div
        ref={parentRef}
        className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full"
      />

      {!error && !ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950 text-white">
          <div className="flex items-center gap-2 text-sm">
            <LoaderCircle className="size-5 animate-spin" />
            Connecting to your classroom…
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 p-4 text-white">
          <div className="max-w-sm space-y-4 text-center">
            <AlertTriangle className="mx-auto size-9 text-amber-400" />
            <div>
              <p className="font-semibold">Classroom could not be loaded</p>
              <p className="mt-1 text-sm text-zinc-400">{error}</p>
            </div>
            <Button onClick={() => setAttempt((value) => value + 1)}>
              <RefreshCw />
              Try again
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
