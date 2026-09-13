import type { PublicBanner } from "@/lib/public-content";

const JUNK_COPY = /\b(testing|lorem(?:\s+ipsum)?|placeholder|asdf)\b/i;

export function isUsablePromoBanner(banner: PublicBanner): boolean {
  const title = banner.title?.trim() ?? "";
  if (title.length < 4) return false;
  const blob = [title, banner.subtitle, banner.badgeText, banner.ctaText]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(" ");
  return !JUNK_COPY.test(blob);
}

export function promoImageUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("images.unsplash.com")) return url;
    parsed.searchParams.set("w", "2400");
    parsed.searchParams.set("h", "1400");
    parsed.searchParams.set("fit", "crop");
    parsed.searchParams.set("crop", "faces,entropy");
    parsed.searchParams.set("q", "80");
    return parsed.toString();
  } catch {
    return url;
  }
}
