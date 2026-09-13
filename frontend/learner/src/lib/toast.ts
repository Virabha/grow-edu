import { toast as sonnerToast, type ExternalToast } from "sonner";

const recent = new Map<string, number>();
const DEDUPE_MS = 900;

function shouldShow(kind: string, message: string): boolean {
  const key = `${kind}:${message}`;
  const now = Date.now();
  const last = recent.get(key) ?? 0;
  if (now - last < DEDUPE_MS) return false;
  recent.set(key, now);
  if (recent.size > 80) {
    for (const [entry, at] of recent) {
      if (now - at > DEDUPE_MS * 4) recent.delete(entry);
    }
  }
  return true;
}

function withDedupe(
  kind: string,
  message: string,
  show: () => string | number,
): string | number | undefined {
  if (!shouldShow(kind, message)) return undefined;
  return show();
}

export const toast = {
  success: (message: string, data?: ExternalToast) =>
    withDedupe("success", message, () =>
      sonnerToast.success(message, {
        id: data?.id ?? `success:${message}`,
        ...data,
      }),
    ),
  error: (message: string, data?: ExternalToast) =>
    withDedupe("error", message, () =>
      sonnerToast.error(message, {
        id: data?.id ?? `error:${message}`,
        ...data,
      }),
    ),
  info: (message: string, data?: ExternalToast) =>
    withDedupe("info", message, () =>
      sonnerToast.info(message, {
        id: data?.id ?? `info:${message}`,
        ...data,
      }),
    ),
  warning: (message: string, data?: ExternalToast) =>
    withDedupe("warning", message, () =>
      sonnerToast.warning(message, {
        id: data?.id ?? `warning:${message}`,
        ...data,
      }),
    ),
  message: (message: string, data?: ExternalToast) =>
    withDedupe("message", message, () =>
      sonnerToast(message, {
        id: data?.id ?? `message:${message}`,
        ...data,
      }),
    ),
  promise: sonnerToast.promise.bind(sonnerToast),
  dismiss: sonnerToast.dismiss.bind(sonnerToast),
  custom: sonnerToast.custom.bind(sonnerToast),
};
