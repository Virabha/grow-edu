export const SITE_CONFIG_TAG = "site-config";

export interface SiteMenuItem {
  id: string;
  label: string;
  url: string;
  openInNewTab: boolean;
  children: SiteMenuItem[];
}

export interface SiteBrand {
  id: string;
  name: string;
  logoUrl: string | null;
  websiteUrl: string | null;
}

export interface SiteSocialLink {
  id: string;
  platform: string;
  url: string | null;
  icon: string | null;
}

export interface SiteConfig {
  settings: {
    general: {
      siteName: string;
      tagline: string;
      contactEmail: string;
      contactPhone: string;
      address: string;
    };
    footer: {
      copyrightText: string;
      showNewsletter: boolean;
      showSocialLinks: boolean;
      footerNote: string;
    };
    logo: {
      lightLogo: string;
      darkLogo: string;
      favicon: string;
      logoAlt: string;
      logoWidth: number;
    };
  };
  menus: Record<string, SiteMenuItem[]>;
  brands: SiteBrand[];
  socialLinks: SiteSocialLink[];
}

const EMPTY: SiteConfig = {
  settings: {
    general: { siteName: "", tagline: "", contactEmail: "", contactPhone: "", address: "" },
    footer: { copyrightText: "", showNewsletter: true, showSocialLinks: true, footerNote: "" },
    logo: { lightLogo: "", darkLogo: "", favicon: "", logoAlt: "", logoWidth: 160 },
  },
  menus: {},
  brands: [],
  socialLinks: [],
};

export async function getSiteConfig(): Promise<SiteConfig> {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:6000").replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/public/site-config`, {
      next: { tags: [SITE_CONFIG_TAG], revalidate: 3600 },
    });
    if (!res.ok) return EMPTY;
    const data = (await res.json()) as Partial<SiteConfig>;
    return {
      settings: { ...EMPTY.settings, ...data.settings } as SiteConfig["settings"],
      menus: data.menus ?? {},
      brands: data.brands ?? [],
      socialLinks: data.socialLinks ?? [],
    };
  } catch {
    return EMPTY;
  }
}

export function menuItems(config: SiteConfig, key: string): SiteMenuItem[] {
  return config.menus[key] ?? [];
}
