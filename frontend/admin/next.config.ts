import type { NextConfig } from "next";

const bunnyStorageHosts = [
  "storage.bunnycdn.com",
  "sg.storage.bunnycdn.com",
  "ny.storage.bunnycdn.com",
  "la.storage.bunnycdn.com",
  "syd.storage.bunnycdn.com",
  "uk.storage.bunnycdn.com",
  "se.storage.bunnycdn.com",
  "br.storage.bunnycdn.com",
  "jh.storage.bunnycdn.com",
] as const;

function resolveAdminOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_ADMIN_URL?.trim().replace(/\/+$/, "");
  if (explicit) {
    try {
      const parsed = new URL(explicit);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {}
  }
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelHost && !/[;,\s/]/.test(vercelHost)) {
    return `https://${vercelHost}`;
  }
  return "http://localhost:6001";
}

const adminOrigin = resolveAdminOrigin();

const nextConfig: NextConfig = {
  // Pin the workspace root to THIS app.
  // Next.js otherwise infers a root by walking up looking for lockfiles, and
  // picking the wrong one resolves PostCSS/Tailwind from the wrong
  // node_modules — which made Turbopack panic on globals.css. Keep this even
  // though the repo-root workspace that first caused it has been removed.
  turbopack: { root: __dirname },
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  images: {
    remotePatterns: [
      ...bunnyStorageHosts.map((hostname) => ({
        protocol: "https" as const,
        hostname,
        pathname: "/**",
      })),
      { protocol: "https", hostname: "*.b-cdn.net", pathname: "/**" },
      { protocol: "https", hostname: "*.bunny.net", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "*.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "drive.google.com", pathname: "/**" },
    ],
  },
  async rewrites() {
    // Prefer 127.0.0.1 — Node fetch rejects port 6000, and on Windows
    // localhost can resolve to ::1 while Nest may only listen on IPv4.
    const backendBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6000")
      .replace(/\/$/, "")
      .replace("://localhost", "://127.0.0.1");
    return [
      {
        source: "/api/:path*",
        destination: `${backendBase}/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: adminOrigin,
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Content-Type",
            value: "application/xml",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/admin/batches/:batchId/sessions/:sessionId/join",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=*, microphone=*, display-capture=*, fullscreen=*, autoplay=*, geolocation=()",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Content-Type",
            value: "text/plain",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
      {
        source: "/courses",
        destination: "/admin/courses",
        permanent: true,
      },
      {
        source: "/instructor/coding-questions",
        destination: "/instructor/coding",
        permanent: false,
      },
      {
        source: "/corporate/enrolments/:path*",
        destination: "/corporate/enrollments/:path*",
        permanent: true,
      },
    ];
  },
};
export default nextConfig;
