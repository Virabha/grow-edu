import { config } from "dotenv";
import { resolve } from "path";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import {
  menus,
  menuItems,
  socialLinks,
  siteSettings,
  homeSections,
} from "../src/database/schema";
import { FOOTER_BLURB, HOME_SECTION_COPY } from "./landing-site-data";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const postgres = require("postgres");

config({ path: resolve(process.cwd(), ".env") });

const DATABASE_URL = process.env.DATABASE_URL;

const FOOTER_MENUS: { key: string; name: string; items: { label: string; url: string }[] }[] = [
  {
    key: "footer-1",
    name: "Quick Links",
    items: [
      { label: "About Us", url: "/about-us" },
      { label: "All Courses", url: "/courses" },
      { label: "Exams", url: "/batches?category=academics" },
      { label: "Skills", url: "/batches?category=executive-and-certificate-program" },
      { label: "Language", url: "/batches?category=language" },
    ],
  },
  {
    key: "footer-2",
    name: "Support",
    items: [
      { label: "Help Centre", url: "/contact" },
      { label: "Become an Instructor", url: "/become-teacher" },
      { label: "Privacy Policy", url: "/privacy-policy" },
      { label: "Terms of Service", url: "/terms" },
      { label: "Instructors", url: "/instructors" },
    ],
  },
  {
    key: "footer-3",
    name: "School Hours",
    items: [
      { label: "Monday – Friday: 9:00 AM – 6:00 PM", url: "/register" },
      { label: "Saturday: 10:00 AM – 4:00 PM", url: "/register" },
      { label: "Sunday: Closed", url: "/register" },
      { label: "JOIN US NOW", url: "/register" },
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
    tagline: "Transform Your Learning Journey",
    contactEmail: "contact@grotutor.com",
    contactPhone: "+91-6309046611",
    address: "House No# 2-13-58, Uppal, Hyderabad, Telangana, Pin - 500039",
  },
  footer: {
    copyrightText: `© ${new Date().getFullYear()} grotutor. All rights reserved.`,
    footerNote: FOOTER_BLURB,
  },
  logo: {
    logoAlt: "grotutor",
  },
  seo: {
    metaTitle: "grotutor — Transform Your Learning Journey",
    metaDescription:
      "grotutor offers 500+ expert-led online courses. Competitive Exams, Professional Skills, Academics & more. 50K+ active students, 100+ expert tutors, 95% success rate.",
  },
};

const HOME_SECTIONS = HOME_SECTION_COPY;

const OVERWRITE_FIELDS: Record<string, Set<string>> = {
  general: new Set(["tagline"]),
  footer: new Set(["copyrightText", "footerNote"]),
  seo: new Set(["metaTitle", "metaDescription"]),
};

const PLACEHOLDER_VALUES = new Set(["", "e2e-test", "e2e-test-2"]);

async function main() {
  if (!DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = postgres(DATABASE_URL);
  const db = drizzle(sql);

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
    } else {
      await db
        .update(menus)
        .set({ name: menu.name, updatedAt: new Date() })
        .where(eq(menus.menuId, row.menuId));
      console.log(`menu "${menu.key}" renamed to "${menu.name}"`);
    }

    const existingItems = await db
      .select({ itemId: menuItems.itemId })
      .from(menuItems)
      .where(eq(menuItems.menuId, row.menuId));
    for (const item of existingItems) {
      await db.delete(menuItems).where(eq(menuItems.itemId, item.itemId));
    }

    for (let i = 0; i < menu.items.length; i++) {
      const item = menu.items[i];
      await db.insert(menuItems).values({
        menuId: row.menuId,
        label: item.label,
        url: item.url,
        displayOrder: i,
        openInNewTab: false,
        isVisible: true,
      });
    }
    console.log(`menu "${menu.key}": ${menu.items.length} items refreshed`);
  }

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
          subtitle: section.subtitle,
          config: section.config,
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
      subtitle: section.subtitle,
      config: section.config,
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
    const overwrite = OVERWRITE_FIELDS[group] ?? new Set<string>();
    let repaired = 0;

    for (const [field, value] of Object.entries(desired)) {
      const existing = current[field];
      const empty =
        typeof existing !== "string" || PLACEHOLDER_VALUES.has(existing);
      if (overwrite.has(field) || empty) {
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
    console.log(`${group} settings: ${repaired} field(s) filled`);
  }

  await sql.end();
  console.log("\nSite chrome seeding complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
