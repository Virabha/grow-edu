export interface EmbedTarget {
  kind: "iframe" | "video";
  src: string;
}

/**
 * Turn a pasted watch/share link into something embeddable. Anything we do not
 * recognise is treated as a direct media file and handed to <video>.
 */
export function toEmbedUrl(raw: string): EmbedTarget {
  const url = raw.trim();

  const youtube = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i,
  );
  if (youtube?.[1]) {
    return { kind: "iframe", src: `https://www.youtube.com/embed/${youtube[1]}` };
  }

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo?.[1]) {
    return { kind: "iframe", src: `https://player.vimeo.com/video/${vimeo[1]}` };
  }

  // Bunny Stream embeds are already iframe URLs.
  if (/iframe\.mediadelivery\.net\/(embed|play)\//i.test(url)) {
    return { kind: "iframe", src: url.replace("/play/", "/embed/") };
  }

  return { kind: "video", src: url };
}

const UNITS = ["B", "KB", "MB", "GB"];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${UNITS[unit]}`;
}
