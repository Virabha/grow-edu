import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../database/schema';
import { brands, socialLinks, menus, menuItems } from '../database/schema';
import { DATABASE_CONNECTION } from '../database/database.module';
import { SettingsService } from '../settings/settings.service';

const PUBLIC_SETTINGS = {
  general: ['siteName', 'tagline', 'contactEmail', 'contactPhone', 'address'],
  footer: ['copyrightText', 'showNewsletter', 'showSocialLinks', 'footerNote'],
  logo: ['lightLogo', 'darkLogo', 'favicon', 'logoAlt', 'logoWidth'],
  seo: ['metaTitle', 'metaDescription', 'ogImage'],
} as const;

export interface PublicMenuItem {
  id: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  children: PublicMenuItem[];
}

@Injectable()
export class SiteConfigService {
  constructor(
    @Inject(DATABASE_CONNECTION)
    private readonly db: PostgresJsDatabase<typeof schema>,
    private readonly settings: SettingsService,
  ) {}

  private pick(
    values: Record<string, unknown>,
    keys: readonly string[],
  ): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const key of keys) out[key] = values[key];
    return out;
  }

  private async getPublicSettings() {
    const groupNames = Object.keys(PUBLIC_SETTINGS) as (keyof typeof PUBLIC_SETTINGS)[];
    const groups = await Promise.all(
      groupNames.map((name) => this.settings.getGroup(name)),
    );
    const out: Record<string, Record<string, unknown>> = {};
    groupNames.forEach((name, i) => {
      out[name] = this.pick(groups[i].values, PUBLIC_SETTINGS[name]);
    });
    return out;
  }

  private buildTree(
    rows: {
      id: string;
      label: string;
      url: string;
      openInNewTab: boolean;
      parentItemId: string | null;
    }[],
  ): PublicMenuItem[] {
    const nodes = new Map<string, PublicMenuItem>();
    for (const row of rows) {
      nodes.set(row.id, {
        id: row.id,
        label: row.label,
        url: row.url,
        openInNewTab: row.openInNewTab,
        children: [],
      });
    }
    const roots: PublicMenuItem[] = [];
    for (const row of rows) {
      const node = nodes.get(row.id);
      if (!node) continue;
      const parent = row.parentItemId ? nodes.get(row.parentItemId) : undefined;
      if (parent) parent.children.push(node);
      else roots.push(node);
    }
    return roots;
  }

  private async getMenus(): Promise<{
    items: Record<string, PublicMenuItem[]>;
    names: Record<string, string>;
  }> {
    const [nameRows, rows] = await Promise.all([
      this.db.select({ key: menus.key, name: menus.name }).from(menus),
      this.db
        .select({
          menuKey: menus.key,
          id: menuItems.itemId,
          label: menuItems.label,
          url: menuItems.url,
          openInNewTab: menuItems.openInNewTab,
          parentItemId: menuItems.parentItemId,
        })
        .from(menuItems)
        .innerJoin(menus, eq(menuItems.menuId, menus.menuId))
        .where(eq(menuItems.isVisible, true))
        .orderBy(asc(menus.key), asc(menuItems.displayOrder)),
    ]);

    const names: Record<string, string> = {};
    for (const row of nameRows) names[row.key] = row.name;

    const byMenu = new Map<string, typeof rows>();
    for (const row of rows) {
      const list = byMenu.get(row.menuKey);
      if (list) list.push(row);
      else byMenu.set(row.menuKey, [row]);
    }

    const items: Record<string, PublicMenuItem[]> = {};
    for (const [key, list] of byMenu) items[key] = this.buildTree(list);
    return { items, names };
  }

  private getBrands() {
    return this.db
      .select({
        id: brands.id,
        name: brands.name,
        logoUrl: brands.logoUrl,
        websiteUrl: brands.websiteUrl,
      })
      .from(brands)
      .where(eq(brands.isActive, true))
      .orderBy(asc(brands.displayOrder), asc(brands.name));
  }

  private getSocialLinks() {
    return this.db
      .select({
        id: socialLinks.id,
        platform: socialLinks.platform,
        url: socialLinks.url,
        icon: socialLinks.icon,
      })
      .from(socialLinks)
      .where(and(eq(socialLinks.isActive, true)))
      .orderBy(asc(socialLinks.displayOrder), asc(socialLinks.platform));
  }

  async getSiteConfig() {
    const [settings, menuCatalog, brandList, socials] = await Promise.all([
      this.getPublicSettings(),
      this.getMenus(),
      this.getBrands(),
      this.getSocialLinks(),
    ]);

    return {
      settings,
      menus: menuCatalog.items,
      menuNames: menuCatalog.names,
      brands: brandList,
      socialLinks: socials,
    };
  }
}
