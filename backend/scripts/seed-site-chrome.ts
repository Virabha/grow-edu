import { config } from "dotenv";
import { resolve } from "path";
import { drizzle } from "drizzle-orm/postgres-js";
import { and, eq } from "drizzle-orm";
import {
  menus,
  menuItems,
  socialLinks,
  siteSettings,
  homeSections,
} from "../src/database/schema";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require("postgres");

config({ path: resolve(process.cwd(), ".env") });

const DATABASE_URL = process.env.DATABASE_URL;

const FOOTER_MENUS: { key: string; name: string; items: { label: string; url: string }[] }[] = [
  {
    key: "footer-1",
    name: "Learn",
    items: [
      { label: "All batches", url: "/batches" },
      { label: "Academics", url: "/batches?category=academics" },
      { label: "Executive programs", url: "/batches?category=executive-and-certificate-program" },
      { label: "Languages", url: "/batches?category=language" },
      { label: "Instructors", url: "/instructors" },
    ],
  },
  {
    key: "footer-2",
    name: "Company",
    items: [
      { label: "Become an instructor", url: "/become-teacher" },
      { label: "Services", url: "/services" },
      { label: "Privacy policy", url: "/privacy-policy" },
      { label: "Terms of service", url: "/terms" },
    ],
  },
  {
    key: "footer-3",
    name: "Support",
    items: [
      { label: "Blog", url: "/blog" },
      { label: "Contact us", url: "/contact" },
    ],
  },
];

const SOCIAL_LINKS = [
  { platform: "facebook", url: "https://www.facebook.com/grotutor", icon: "Facebook" },
  { platform: "linkedin", url: "https://www.linkedin.com/company/grotutor", icon: "Linkedin" },
  { platform: "youtube", url: "https://www.youtube.com/@grotutor", icon: "Youtube" },
  { platform: "instagram", url: "https://www.instagram.com/grotutor", icon: "Instagram" },
];

const SETTINGS_DEFAULTS: Record<string, Record<string, string>> = {
  general: {
    siteName: "grotutor",
    tagline: "Online Learning Platform",
    contactEmail: "contact@grotutor.com",
    contactPhone: "+91-6309046611",
    address: "House No# 2-13-58, Uppal, Hyderabad, Telangana, Pin - 500039",
  },
  footer: {
    copyrightText: `© ${new Date().getFullYear()} grotutor. All rights reserved.`,
    footerNote: "Designed in Hyderabad. Built for India.",
  },
  logo: {
    logoAlt: "grotutor",
  },
};

const HOME_SECTIONS: { key: string; title: string }[] = [
  { key: "hero", title: "Hero" },
  { key: "stats", title: "Stats strip" },
  { key: "brands", title: "Brands / trusted by" },
  { key: "banners", title: "Promo banners" },
  { key: "categories", title: "Categories" },
  { key: "courses", title: "Courses carousel" },
  { key: "why", title: "Why choose us" },
  { key: "instructors", title: "Instructors" },
  { key: "testimonials", title: "Testimonials" },
  { key: "workshop", title: "Workshop CTA" },
  { key: "faq", title: "FAQ" },
  { key: "explore", title: "Explore tiles" },
  { key: "coding", title: "Coding rail" },
];

const PLACEHOLDER_VALUES = new Set(["", "e2e-test", "e2e-test-2"]);

async function main() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = postgres(DATABASE_URL);
  const db = drizzle(sql);

  let created = 0;
  let skipped = 0;

  for (const menu of FOOTER_MENUS) {
    let [row] = await db
      .select({ menuId: menus.menuId })
      .from(menus)
      .where(eq(menus.key, menu.key))
      .limit(1);

    if (!row) {
      [row] = await db
        .insert(menus)
        .values({ key: menu.key, name: menu.name })
        .returning({ menuId: menus.menuId });
      console.log(`menu "${menu.key}" created`);
    }

    for (let i = 0; i < menu.items.length; i++) {
      const item = menu.items[i];
      const [existing] = await db
        .select({ itemId: menuItems.itemId })
        .from(menuItems)
        .where(and(eq(menuItems.menuId, row.menuId), eq(menuItems.label, item.label)))
        .limit(1);

      if (existing) {
        skipped++;
        continue;
      }

      await db.insert(menuItems).values({
        menuId: row.menuId,
        label: item.label,
        url: item.url,
        displayOrder: i,
        openInNewTab: false,
        isVisible: true,
      });
      created++;
    }
  }
  console.log(`menu items: ${created} created, ${skipped} already present`);

  let socialCreated = 0;
  for (let i = 0; i < SOCIAL_LINKS.length; i++) {
    const link = SOCIAL_LINKS[i];
    const [existing] = await db
      .select({ id: socialLinks.id })
      .from(socialLinks)
      .where(eq(socialLinks.platform, link.platform))
      .limit(1);
    if (existing) continue;
    await db.insert(socialLinks).values({
      platform: link.platform,
      url: link.url,
      icon: link.icon,
      displayOrder: i,
      isActive: true,
    });
    socialCreated++;
  }
  console.log(`social links: ${socialCreated} created, ${SOCIAL_LINKS.length - socialCreated} already present`);

  let sectionsCreated = 0;
  let sectionsUpdated = 0;
  for (let i = 0; i < HOME_SECTIONS.length; i++) {
    const section = HOME_SECTIONS[i];
    const [existing] = await db
      .select({ sectionId: homeSections.sectionId })
      .from(homeSections)
      .where(eq(homeSections.key, section.key))
      .limit(1);
    if (existing) {
      await db
        .update(homeSections)
        .set({
          title: section.title,
          displayOrder: i,
          updatedAt: new Date(),
        })
        .where(eq(homeSections.sectionId, existing.sectionId));
      sectionsUpdated++;
      continue;
    }
    await db.insert(homeSections).values({
      key: section.key,
      title: section.title,
      displayOrder: i,
      visible: true,
    });
    sectionsCreated++;
  }
  console.log(
    `home sections: ${sectionsCreated} created, ${sectionsUpdated} refreshed`,
  );

  for (const [group, desired] of Object.entries(SETTINGS_DEFAULTS)) {
    const key = `settings:${group}`;
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    const current = (row?.value ?? {}) as Record<string, unknown>;
    const next = { ...current };
    let repaired = 0;

    for (const [field, value] of Object.entries(desired)) {
      const existing = current[field];
      if (typeof existing !== "string" || PLACEHOLDER_VALUES.has(existing)) {
        next[field] = value;
        repaired++;
      }
    }

    if (repaired === 0) {
      console.log(`${group} settings: already populated, left untouched`);
      continue;
    }

    await db
      .insert(siteSettings)
      .values({ key, value: next, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [siteSettings.organizationId, siteSettings.key],
        set: { value: next, updatedAt: new Date() },
      });
    console.log(`${group} settings: ${repaired} empty/placeholder field(s) filled`);
  }

  await sql.end();
  console.log("\nSite chrome seeding complete (insert-only, nothing deleted).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
