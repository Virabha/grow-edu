import { config } from "dotenv";
import { resolve } from "path";
import { drizzle } from "drizzle-orm/postgres-js";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require("postgres");
import { banners } from "../src/database/schema";
import { eq } from "drizzle-orm";
import { BANNER_COPY } from "./landing-site-data";

config({ path: resolve(process.cwd(), ".env") });

const DATABASE_URL = process.env.DATABASE_URL;
const BUNNY_ZONE = process.env.BUNNY_STORAGE_ZONE_NAME;
const BUNNY_API_KEY = process.env.BUNNY_STORAGE_API_KEY;
const BUNNY_CDN = process.env.BUNNY_CDN_HOSTNAME;
const BUNNY_REGION = process.env.BUNNY_STORAGE_REGION;

const useBunny = !!(BUNNY_ZONE && BUNNY_API_KEY && BUNNY_CDN);

function getBunnyStorageBaseUrl(): string {
  const regionPrefix = BUNNY_REGION ? `${BUNNY_REGION.toLowerCase()}.` : "";
  return `https://${regionPrefix}storage.bunnycdn.com`;
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`Download failed: ${res.status} ${url}`);
  return Buffer.from(new Uint8Array(await res.arrayBuffer()));
}

async function uploadToBunny(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  if (!useBunny || !BUNNY_ZONE || !BUNNY_API_KEY || !BUNNY_CDN) {
    throw new Error("Bunny Storage env vars required for upload");
  }
  const url = `${getBunnyStorageBaseUrl()}/${BUNNY_ZONE}/${key}`;
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      AccessKey: BUNNY_API_KEY,
      "Content-Type": contentType,
    },
    body: new Uint8Array(buffer),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Bunny Storage upload failed (${response.status}): ${body}`);
  }
  return `https://${BUNNY_CDN}/${key}`;
}

const FREE_BANNER_IMAGES = BANNER_COPY;

async function seedBanners() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");

  if (useBunny) {
    console.log("Bunny Storage configured — uploading banner images to Bunny.");
  } else {
    console.log("Bunny not configured — using Unsplash URLs directly.");
  }

  const sql = postgres(DATABASE_URL);
  const db = drizzle(sql);

  const existing = await db.select({ bannerId: banners.bannerId }).from(banners);
  if (existing.length > 0) {
    console.log(
      `Clearing ${existing.length} existing banners before re-seeding...`
    );
    for (const b of existing) {
      await db.delete(banners).where(eq(banners.bannerId, b.bannerId));
    }
  }

  for (let i = 0; i < FREE_BANNER_IMAGES.length; i++) {
    const banner = FREE_BANNER_IMAGES[i];
    let imageUrl = banner.url;
    if (useBunny) {
      try {
        console.log(`Downloading and uploading banner ${i + 1} to Bunny...`);
        const buffer = await downloadImage(banner.url);
        const key = `seed/banners/banner-${Date.now()}-${i}.jpg`;
        imageUrl = await uploadToBunny(buffer, key, "image/jpeg");
        console.log(`Uploaded to Bunny: ${key}`);
      } catch (e) {
        console.warn(
          `Bunny upload failed for banner ${i + 1}, using Unsplash URL:`,
          (e as Error).message
        );
      }
    } else {
      console.log(`Using Unsplash URL for banner ${i + 1}: ${banner.title}`);
    }
    await db.insert(banners).values({
      title: banner.title,
      subtitle: banner.subtitle,
      description: banner.description,
      imageUrl,
      overlayColor: "rgba(0,0,0,0.4)",
      overlayOpacity: 40,
      textColor: "#ffffff",
      textAlign: banner.textAlign ?? "left",
      ctaText: banner.ctaText,
      ctaLink: banner.ctaLink,
      ctaStyle: "primary",
      secondaryCtaText: banner.secondaryCtaText ?? null,
      secondaryCtaLink: banner.secondaryCtaLink ?? null,
      badgeText: banner.badgeText,
      badgeColor: banner.badgeColor ?? null,
      displayOrder: i,
      isActive: true,
    });
    console.log(`Inserted banner ${i + 1}: "${banner.title}"`);
  }

  await sql.end();
  console.log(`\nSeeded ${FREE_BANNER_IMAGES.length} banners successfully.`);
}

seedBanners().catch((err) => {
  console.error(err);
  process.exit(1);
});
