import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { SITE_CONFIG_TAG } from "@/lib/site-config";
import {
  TESTIMONIALS_TAG,
  HOME_SECTIONS_TAG,
  CONTENT_BLOCKS_TAG,
  PAGES_TAG,
} from "@/lib/public-content";
import { BLOG_TAG } from "@/lib/blog";

const KNOWN_TAGS = new Set([
  SITE_CONFIG_TAG,
  TESTIMONIALS_TAG,
  HOME_SECTIONS_TAG,
  CONTENT_BLOCKS_TAG,
  PAGES_TAG,
  BLOG_TAG,
]);

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;

  if (!secret) {
    return NextResponse.json(
      { revalidated: false, reason: "REVALIDATE_SECRET is not configured" },
      { status: 503 },
    );
  }

  if (request.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ revalidated: false }, { status: 401 });
  }

  let tags: string[] = [];
  try {
    const body = (await request.json()) as { tags?: unknown };
    if (Array.isArray(body.tags)) {
      tags = body.tags.filter((t): t is string => typeof t === "string");
    }
  } catch {
    tags = [];
  }

  const accepted = tags.filter((t) => KNOWN_TAGS.has(t));
  const target = accepted.length > 0 ? accepted : [...KNOWN_TAGS];

  for (const tag of target) revalidateTag(tag, "max");

  return NextResponse.json({ revalidated: true, tags: target });
}
