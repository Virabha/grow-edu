import { config } from "dotenv";
import { resolve } from "path";
import { drizzle } from "drizzle-orm/postgres-js";
import {
  faqs,
  whyChooseUs,
  testimonials,
  services,
  siteSettings,
  contentBlocks,
} from "../src/database/schema";
import { eq } from "drizzle-orm";
import {
  FAQ_DATA,
  WHY_CHOOSE_US_DATA,
  TESTIMONIAL_DATA,
  SERVICES_DATA,
} from "./landing-cms-data";
import {
  ABOUT_HERO,
  ABOUT_VISION_MISSION,
  ABOUT_VALUES,
  ABOUT_WHAT_WE_OFFER,
  ABOUT_LEADERSHIP,
  ABOUT_SETTINGS,
  HERO_CONFIG,
  STATS_BLOCK,
  WORKSHOP_CTA_BLOCK,
  EXPLORE_BLOCK,
  PAGE_CHROME_BLOCK,
} from "./landing-site-data";

const postgres = require("postgres");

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

async function downloadAndUploadToBunny(
  url: string,
  key: string
): Promise<string> {
  if (!useBunny || !BUNNY_ZONE || !BUNNY_API_KEY || !BUNNY_CDN) return url;
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    const buffer = Buffer.from(new Uint8Array(await res.arrayBuffer()));
    const uploadUrl = `${getBunnyStorageBaseUrl()}/${BUNNY_ZONE}/${key}`;
    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        AccessKey: BUNNY_API_KEY,
        "Content-Type": "image/jpeg",
      },
      body: new Uint8Array(buffer),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Bunny upload failed (${response.status}): ${body}`);
    }
    return `https://${BUNNY_CDN}/${key}`;
  } catch (e) {
    console.warn(`Bunny upload failed for ${key}:`, (e as Error).message);
    return url;
  }
}

async function upsertSetting(
  db: ReturnType<typeof drizzle>,
  key: string,
  value: Record<string, unknown>
) {
  await db
    .insert(siteSettings)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [siteSettings.organizationId, siteSettings.key],
      set: { value, updatedAt: new Date() },
    });
}

async function upsertBlock(
  db: ReturnType<typeof drizzle>,
  key: string,
  payload: Record<string, unknown>
) {
  await db
    .insert(contentBlocks)
    .values({ key, payload, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [contentBlocks.organizationId, contentBlocks.key],
      set: { payload, updatedAt: new Date() },
    });
}

async function seedCms() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");

  if (useBunny) {
    console.log("Bunny Storage configured — uploading CMS images to Bunny.");
  }

  const sql = postgres(DATABASE_URL);
  const db = drizzle(sql);
  const ts = Date.now();

  console.log("\n--- Seeding FAQs ---");
  const existingFaqs = await db.select().from(faqs);
  if (existingFaqs.length > 0) {
    for (const f of existingFaqs) {
      await db.delete(faqs).where(eq(faqs.faqId, f.faqId));
    }
    console.log(`Cleared ${existingFaqs.length} existing FAQs`);
  }
  for (let i = 0; i < FAQ_DATA.length; i++) {
    await db.insert(faqs).values({
      question: FAQ_DATA[i].question,
      answer: FAQ_DATA[i].answer,
      displayOrder: i,
      isActive: true,
    });
  }
  console.log(`Inserted ${FAQ_DATA.length} FAQs`);

  console.log("\n--- Seeding Why Choose Us ---");
  const existingWhy = await db.select().from(whyChooseUs);
  if (existingWhy.length > 0) {
    for (const w of existingWhy) {
      await db.delete(whyChooseUs).where(eq(whyChooseUs.id, w.id));
    }
    console.log(`Cleared ${existingWhy.length} existing entries`);
  }
  for (let i = 0; i < WHY_CHOOSE_US_DATA.length; i++) {
    const item = WHY_CHOOSE_US_DATA[i];
    await db.insert(whyChooseUs).values({
      iconName: item.iconName,
      iconColor: item.iconColor,
      iconBg: item.iconBg,
      title: item.title,
      description: item.description,
      displayOrder: i,
      isActive: true,
    });
  }
  console.log(`Inserted ${WHY_CHOOSE_US_DATA.length} Why Choose Us entries`);

  console.log("\n--- Seeding Testimonials ---");
  const existingTestimonials = await db.select().from(testimonials);
  if (existingTestimonials.length > 0) {
    for (const t of existingTestimonials) {
      await db
        .delete(testimonials)
        .where(eq(testimonials.testimonialId, t.testimonialId));
    }
    console.log(`Cleared ${existingTestimonials.length} existing testimonials`);
  }
  for (let i = 0; i < TESTIMONIAL_DATA.length; i++) {
    const t = TESTIMONIAL_DATA[i];
    let avatarUrl = t.avatarUrl;
    if (useBunny && avatarUrl) {
      avatarUrl = await downloadAndUploadToBunny(
        avatarUrl,
        `seed/testimonials/avatar-${ts}-${i}.jpg`
      );
      console.log(`Uploaded avatar for ${t.name}`);
    }
    await db.insert(testimonials).values({
      name: t.name,
      role: t.role,
      company: t.company,
      rating: t.rating,
      text: t.text,
      course: t.course,
      avatarUrl,
      displayOrder: i,
      isActive: true,
    });
  }
  console.log(`Inserted ${TESTIMONIAL_DATA.length} testimonials`);

  console.log("\n--- Seeding Services ---");
  const existingServices = await db.select().from(services);
  if (existingServices.length > 0) {
    for (const s of existingServices) {
      await db.delete(services).where(eq(services.serviceId, s.serviceId));
    }
    console.log(`Cleared ${existingServices.length} existing services`);
  }
  for (let i = 0; i < SERVICES_DATA.length; i++) {
    const s = SERVICES_DATA[i];
    let imageUrl = s.imageUrl;
    if (useBunny) {
      imageUrl = await downloadAndUploadToBunny(
        imageUrl,
        `seed/services/service-${ts}-${i}.jpg`
      );
      console.log(`Uploaded image for ${s.title}`);
    }
    await db.insert(services).values({
      title: s.title,
      slug: s.slug,
      description: s.description,
      imageUrl,
      iconName: s.iconName,
      displayOrder: i,
      isActive: true,
    });
  }
  console.log(`Inserted ${SERVICES_DATA.length} services`);

  console.log("\n--- Seeding site settings ---");
  await upsertSetting(db, "about", ABOUT_SETTINGS as Record<string, unknown>);
  await upsertSetting(db, "aboutHero", ABOUT_HERO as Record<string, unknown>);
  await upsertSetting(db, "aboutVisionMission", ABOUT_VISION_MISSION as Record<string, unknown>);
  await upsertSetting(db, "aboutValues", ABOUT_VALUES as Record<string, unknown>);
  await upsertSetting(db, "aboutWhatWeOffer", ABOUT_WHAT_WE_OFFER as Record<string, unknown>);
  await upsertSetting(db, "aboutLeadership", ABOUT_LEADERSHIP as Record<string, unknown>);
  await upsertSetting(db, "heroConfig", HERO_CONFIG as Record<string, unknown>);
  console.log("Updated about, hero, vision, values, leadership settings");

  console.log("\n--- Seeding content blocks ---");
  await upsertBlock(db, "stats", STATS_BLOCK as Record<string, unknown>);
  await upsertBlock(db, "workshop-cta", WORKSHOP_CTA_BLOCK as Record<string, unknown>);
  await upsertBlock(db, "explore", EXPLORE_BLOCK as Record<string, unknown>);
  await upsertBlock(db, "page-chrome", PAGE_CHROME_BLOCK as Record<string, unknown>);
  console.log("Updated stats, workshop-cta, explore, and page-chrome blocks");

  await sql.end();
  console.log("\nCMS seeding complete!");
}

seedCms().catch((err) => {
  console.error(err);
  process.exit(1);
});
