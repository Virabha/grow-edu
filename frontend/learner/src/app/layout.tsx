import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Sora } from "next/font/google";
import Script from "next/script";

import "../../globals.css";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ServiceWorkerRegister } from "@/components/providers/service-worker-register";
import { PreviewBridge } from "@/components/landing/preview-bridge";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "grotutor — Online Learning Platform",
    template: "%s | grotutor",
  },
  description:
    "Redefining the future of learning. 50K+ active students, 100+ expert tutors, 95% success rate. Expert-led courses in Competitive Exams, Professional Skills, Academics, and more.",
  keywords: [
    "online courses",
    "grotutor",
    "education",
    "e-learning",
    "competitive exams",
    "professional skills",
    "UPSC courses",
    "IIT JEE",
    "digital marketing",
    "data science",
  ],
  authors: [{ name: "grotutor" }],
  creator: "grotutor",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://grotutor.com",
    siteName: "grotutor",
    title: "grotutor — Online Learning Platform",
    description:
      "50K+ active students. 100+ expert tutors. 95% success rate. Expert-led courses across Exams, Skills, Academics & more.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "grotutor",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "grotutor",
    description:
      "Online Learning Platform. 50K+ active students. 100+ expert tutors.",
    images: ["https://grotutor.com/og-image.png"],
  },
  robots: "index, follow",
  metadataBase: new URL("https://grotutor.com"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAF8" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

type MaintenanceStatus = {
  enabled: boolean;
  title: string;
  message: string;
  expectedBack: string;
};

type AnalyticsConfig = {
  analyticsEnabled: boolean;
  ga4MeasurementId: string | null;
  gtmEnabled: boolean;
  gtmContainerId: string | null;
};

async function fetchPublicConfig(): Promise<{
  maintenance: MaintenanceStatus | null;
  analytics: AnalyticsConfig | null;
}> {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:6000").replace(/\/$/, "");
  try {
    const [maintenanceRes, analyticsRes] = await Promise.all([
      fetch(`${base}/public/maintenance`, { cache: "no-store" }),
      fetch(`${base}/public/analytics-config`, { next: { revalidate: 300 } }),
    ]);
    const maintenance = maintenanceRes.ok
      ? ((await maintenanceRes.json()) as MaintenanceStatus)
      : null;
    const analytics = analyticsRes.ok
      ? ((await analyticsRes.json()) as AnalyticsConfig)
      : null;
    return { maintenance, analytics };
  } catch {
    return { maintenance: null, analytics: null };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { maintenance, analytics } = await fetchPublicConfig();

  if (maintenance?.enabled) {
    return (
      <html lang="en" suppressHydrationWarning>
        <body
          className={`${sora.className} ${sora.variable} ${plexMono.variable} antialiased`}
        >
          <div className="min-h-screen flex items-center justify-center bg-background p-6">
            <div className="max-w-lg w-full text-center space-y-4">
              <h1 className="text-3xl font-bold">{maintenance.title}</h1>
              <p className="text-muted-foreground">{maintenance.message}</p>
              {maintenance.expectedBack && (
                <p className="text-sm text-muted-foreground">
                  Expected back: {maintenance.expectedBack}
                </p>
              )}
            </div>
          </div>
        </body>
      </html>
    );
  }

  const ga4Id =
    analytics?.analyticsEnabled && analytics.ga4MeasurementId
      ? analytics.ga4MeasurementId
      : null;

  const gtmId =
    analytics?.gtmEnabled && analytics.gtmContainerId
      ? analytics.gtmContainerId
      : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "EducationalOrganization",
              name: "grotutor",
              url: "https://grotutor.com",
              logo: "https://grotutor.com/logo.png",
              description:
                "India's leading online education platform — redefining the future of learning.",
              address: {
                "@type": "PostalAddress",
                streetAddress:
                  "Unit # 1801, Vasavi Sky City, Gachibowli X Road",
                addressLocality: "Hyderabad",
                addressRegion: "Telangana",
                addressCountry: "IN",
              },
              contactPoint: {
                "@type": "ContactPoint",
                telephone: "+91-6309046611",
                email: "contact@grotutor.com",
                contactType: "customer service",
                availableLanguage: ["English", "Hindi", "Telugu"],
              },
              sameAs: [
                "https://www.facebook.com/grotutor",
                "https://www.linkedin.com/company/grotutor",
                "https://www.youtube.com/@grotutor",
                "https://www.instagram.com/grotutor",
              ],
            }),
          }}
        />
      </head>
      <body
        className={`${sora.className} ${sora.variable} ${plexMono.variable} antialiased`}
      >
        <ThemeProvider>
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        <QueryProvider>
          {children}
          <PreviewBridge />
          <Toaster position="top-center" richColors closeButton />
          <ServiceWorkerRegister />
        </QueryProvider>
        </ThemeProvider>
        {gtmId && (
          <Script
            id="gtm-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        )}
        {ga4Id && (
          <Script
            id="ga4-src"
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
            strategy="afterInteractive"
          />
        )}
        {ga4Id && (
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`,
            }}
          />
        )}
      </body>
    </html>
  );
}
