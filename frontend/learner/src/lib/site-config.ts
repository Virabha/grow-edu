import { getPublicJson } from "./public-http";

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
    seo: {
      metaTitle: string;
      metaDescription: string;
      ogImage: string;
    };
  };
  menus: Record<string, SiteMenuItem[]>;
  menuNames: Record<string, string>;
  brands: SiteBrand[];
  socialLinks: SiteSocialLink[];
}

const EMPTY: SiteConfig = {
  settings: {
    general: { siteName: "", tagline: "", contactEmail: "", contactPhone: "", address: "" },
    footer: { copyrightText: "", showNewsletter: true, showSocialLinks: true, footerNote: "" },
    logo: { lightLogo: "", darkLogo: "", favicon: "", logoAlt: "", logoWidth: 160 },
    seo: { metaTitle: "", metaDescription: "", ogImage: "" },
  },
  menus: {},
  menuNames: {},
  brands: [],
  socialLinks: [],
};

export async function getSiteConfig(): Promise<SiteConfig> {
  const data = await getPublicJson<Partial<SiteConfig>>("/public/site-config", {});
  const incoming = data.settings;
  return {
    settings: {
      general: { ...EMPTY.settings.general, ...incoming?.general },
      footer: { ...EMPTY.settings.footer, ...incoming?.footer },
      logo: { ...EMPTY.settings.logo, ...incoming?.logo },
      seo: { ...EMPTY.settings.seo, ...incoming?.seo },
    },
    menus: data.menus ?? {},
    menuNames: data.menuNames ?? {},
    brands: data.brands ?? [],
    socialLinks: data.socialLinks ?? [],
  };
}

export function menuItems(config: SiteConfig, key: string): SiteMenuItem[] {
  return config.menus[key] ?? [];
}
