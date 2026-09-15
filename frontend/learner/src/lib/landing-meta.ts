import type { Metadata } from "next";
import { getSiteConfig } from "./site-config";

export async function landingMetadata(overrides?: {
  title?: string;
  description?: string;
}): Promise<Metadata> {
  const config = await getSiteConfig();
  const siteName = config.settings.general.siteName.trim();
  const tagline = config.settings.general.tagline.trim();
  const metaTitle = config.settings.seo.metaTitle.trim();
  const metaDescription = config.settings.seo.metaDescription.trim();
  const title = overrides?.title?.trim() || metaTitle || [siteName, tagline].filter(Boolean).join(" — ");
  const description = overrides?.description?.trim() || metaDescription || tagline;
  if (!title && !description) return {};
  return {
    title: title || undefined,
    description: description || undefined,
    openGraph: {
      title: title || undefined,
      description: description || undefined,
      siteName: siteName || undefined,
      type: "website",
    },
  };
}
