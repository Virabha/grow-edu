"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Radio, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/api/errors";
import { batchesApi } from "@/lib/api/services/batches";

interface JitsiExternalApiOptions {
  roomName: string;
  parentNode: HTMLElement;
  width: string;
  height: string;
  jwt?: string;
  configOverwrite?: Record<string, unknown>;
}

interface JitsiExternalApiInstance {
  addEventListener(eventName: string, listener: () => void): void;
  dispose(): void;
  executeCommand(command: string, ...args: unknown[]): void;
}

type JitsiExternalApiConstructor = new (
  domain: string,
  options: JitsiExternalApiOptions,
) => JitsiExternalApiInstance;

declare global {
  interface Window {
    JitsiMeetExternalAPI?: JitsiExternalApiConstructor;
  }
}

let externalApiScript:
  | { source: string; promise: Promise<JitsiExternalApiConstructor> }
  | undefined;

function validatedHttpUrl(value: string, label: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} is not a valid URL`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${label} must use HTTP or HTTPS`);
  }
  return url.toString();
}

function validatedExternalMeetingUrl(value: string): string {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    throw new Error(
      "Only secure HTTPS meeting links without embedded credentials can be opened",
    );
  }
  return url.toString();
}

function loadJitsiExternalApi(source: string): Promise<JitsiExternalApiConstructor> {
  if (window.JitsiMeetExternalAPI) {
    return Promise.resolve(window.JitsiMeetExternalAPI);
  }
  if (externalApiScript?.source === source) return externalApiScript.promise;

  const promise = new Promise<JitsiExternalApiConstructor>((resolve, reject) => {
    const existing = Array.from(document.scripts).find(
      (script) => script.src === source,
    );
    const script = existing ?? document.createElement("script");

    const loaded = () => {
      if (window.JitsiMeetExternalAPI) {
        resolve(window.JitsiMeetExternalAPI);
      } else {
        reject(new Error("The hosted classroom could not be initialized"));
      }
    };
    const failed = () => reject(new Error("The hosted classroom failed to load"));

    script.addEventListener("load", loaded, { once: true });
    script.addEventListener("error", failed, { once: true });
    if (!existing) {
      script.src = source;
      script.async = true;
      script.dataset.groeduJitsi = "true";
      document.head.appendChild(script);
    }
  }).catch((error: unknown) => {
    externalApiScript = undefined;
    throw error;
  });

  externalApiScript = { source, promise };
  return promise;
}

type RoomPhase = "CONNECTING" | "ACTIVE" | "REDIRECTING" | "CONSENT";

function isConsentRequired(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const response = (error as { response?: { data?: unknown } }).response;
  const data = response?.data;
  if (typeof data !== "object" || data === null) return false;
  return (data as { code?: unknown }).code === "RECORDING_CONSENT_REQUIRED";
}

export function LiveClassRoom({
  batchId,
  sessionId,
}: {
  batchId: string;
  sessionId: string;
}) {
  const router = useRouter();
  const meetingNodeRef = useRef<HTMLDivElement>(null);
  const meetingApiRef = useRef<JitsiExternalApiInstance | null>(null);
  const attendanceRecordedRef = useRef(false);
  const [phase, setPhase] = useState<RoomPhase>("CONNECTING");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [accepting, setAccepting] = useState(false);

  const acceptRecording = useCallback(async () => {
    setAccepting(true);
    try {
      await batchesApi.acceptRecordingConsent(batchId);
      setPhase("CONNECTING");
      setAttempt((value) => value + 1);
    } catch (consentError) {
      setError(
        getApiError(consentError, "Your acknowledgement could not be saved").message,
      );
    } finally {
      setAccepting(false);
    }
  }, [batchId]);

  const recordAttendance = useCallback(() => {
    if (attendanceRecordedRef.current) return;
    attendanceRecordedRef.current = true;
    void batchesApi.recordAttendance(batchId, sessionId).catch(() => {
      attendanceRecordedRef.current = false;
    });
  }, [batchId, sessionId]);

  const leaveClass = useCallback(() => {
    meetingApiRef.current?.executeCommand("hangup");
    window.close();
    if (!window.closed) router.replace("/my-batches");
  }, [router]);

  useEffect(() => {
    const meetingNode = meetingNodeRef.current;
    if (!meetingNode) return;
    const parentNode: HTMLElement = meetingNode;

    let disposed = false;
    let meetingApi: JitsiExternalApiInstance | null = null;

    async function connect() {
      try {
        const join = await batchesApi.joinSession(batchId, sessionId);
        if (disposed) return;

        if (!join.jitsi) {
          const streamUrl = validatedExternalMeetingUrl(join.joinUrl);
          setPhase("REDIRECTING");
          recordAttendance();
          window.location.replace(streamUrl);
          return;
        }
        const JitsiMeetExternalAPI = await loadJitsiExternalApi(
          validatedHttpUrl(join.jitsi.externalApiUrl, "The classroom provider"),
        );
        if (disposed) return;

        meetingApi = new JitsiMeetExternalAPI(join.jitsi.domain, {
          roomName: join.jitsi.roomName,
          parentNode,
          width: "100%",
          height: "100%",
          ...(join.token ? { jwt: join.token } : {}),
          configOverwrite: {
            disableDeepLinking: true,
            prejoinPageEnabled: true,
          },
        });
        meetingApiRef.current = meetingApi;
        meetingApi.addEventListener("videoConferenceJoined", recordAttendance);
        meetingApi.addEventListener("readyToClose", leaveClass);
        setPhase("ACTIVE");
      } catch (connectError) {
        if (disposed) return;
        if (isConsentRequired(connectError)) {
          setPhase("CONSENT");
          return;
        }
        setError(
          getApiError(connectError, "The live classroom could not be opened").message,
        );
      }
    }

    void connect();
    return () => {
      disposed = true;
      meetingApi?.dispose();
      if (meetingApiRef.current === meetingApi) meetingApiRef.current = null;
      parentNode.replaceChildren();
    };
  }, [attempt, batchId, leaveClass, recordAttendance, sessionId]);

  return (
    <div className="fixed inset-0 z-[100] flex min-h-dvh flex-col bg-[#090b10] text-white">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#11141b] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Radio className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Groedu live classroom</p>
            <p className="flex items-center gap-1 text-[11px] text-white/55">
              <ShieldCheck className="size-3 text-emerald-400" />
              Secure hosted meeting
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={leaveClass}
          className="rounded-full"
        >
          <X className="size-3.5" />
          Leave
        </Button>
      </header>

      <main className="relative min-h-0 flex-1">
        <div ref={meetingNodeRef} className="absolute inset-0 [&_iframe]:block" />

        {phase === "CONSENT" && !error ? (
          <div className="absolute inset-0 grid place-items-center bg-[#090b10] px-6">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
                <Radio className="size-6" />
              </span>
              <h1 className="mt-4 text-xl font-semibold">This class is recorded</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                Your camera, microphone and any screen you share are recorded and
                saved to this course. Learners enrolled in this course, including
                future batches, can watch the recording afterwards.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                You can join with your camera and microphone off. You only need to
                acknowledge this once for this batch.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={leaveClass}
                  disabled={accepting}
                  className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  Not now
                </Button>
                <Button
                  type="button"
                  onClick={() => void acceptRecording()}
                  disabled={accepting}
                >
                  {accepting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  I understand, join
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {phase !== "ACTIVE" && phase !== "CONSENT" && !error ? (
          <div className="absolute inset-0 grid place-items-center bg-[#090b10] px-6">
            <div className="flex max-w-sm flex-col items-center text-center">
              <span className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Loader2 className="size-7 animate-spin" />
              </span>
              <h1 className="text-xl font-semibold">
                {phase === "REDIRECTING"
                  ? "Opening your class"
                  : "Preparing your classroom"}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/55">
                {phase === "REDIRECTING"
                  ? "You are being sent to the external class provider."
                  : "Verifying your access and connecting you securely..."}
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="absolute inset-0 grid place-items-center bg-[#090b10] px-6">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center shadow-2xl">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                <Radio className="size-6" />
              </span>
              <h1 className="mt-4 text-xl font-semibold">Could not join the class</h1>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{error}</p>
              <div className="mt-6 flex justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={leaveClass}
                  className="border-white/15 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  Go back
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setPhase("CONNECTING");
                    setAttempt((value) => value + 1);
                  }}
                >
                  Try again
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
