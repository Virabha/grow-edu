import type { NextConfig } from "next";

const cacheBuster =
  process.env.RAILWAY_GIT_COMMIT_SHA ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.SOURCE_VERSION ??
  String(Date.now());

function parseAdminOrigins(raw: string | undefined): string[] {
  const value = (raw ?? "").trim();
  const source = value || "http://localhost:6001";
  const results: string[] = [];
  for (const part of source.split(",")) {
    const candidate = part.trim().replace(/\/+$/, "");
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !/[;,\s]/.test(parsed.origin)
      ) {
        results.push(parsed.origin);
      }
    } catch {}
  }
  return results;
}

const frameAncestors = ["frame-ancestors", "'self'", ...parseAdminOrigins(process.env.ADMIN_URL)].join(" ");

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

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_CACHE_BUSTER: cacheBuster },
  turbopack: { root: __dirname },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "*.amazonaws.com", pathname: "/**" },
      ...bunnyStorageHosts.map((hostname) => ({
        protocol: "https" as const,
        hostname,
        pathname: "/**",
      })),
      { protocol: "https", hostname: "*.b-cdn.net", pathname: "/**" },
      { protocol: "https", hostname: "*.bunny.net", pathname: "/**" },
      { protocol: "https", hostname: "drive.google.com", pathname: "/**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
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
            key: "Content-Security-Policy",
            value: frameAncestors,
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
        source: "/live-class/:batchId/:sessionId",
        headers: [
          {
            key: "Permissions-Policy",
            value:
              "camera=*, microphone=*, display-capture=*, fullscreen=*, autoplay=*, geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/about", destination: "/about-us", permanent: false },
      { source: "/enrollments", destination: "/my-courses", permanent: false },
      { source: "/certificates", destination: "/dashboard", permanent: false },
      { source: "/notifications", destination: "/dashboard", permanent: false },
      { source: "/batches/:slug/certificate", destination: "/my-batches", permanent: false },
      { source: "/practice/problems/:slug", destination: "/coding", permanent: false },
      { source: "/paths/:pathId/certificate", destination: "/dashboard", permanent: false },
      { source: "/habits/report/:reportId", destination: "/dashboard", permanent: false },
    ];
  },
  async rewrites() {
    const backendBase = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:6000"
    )
      .replace(/\/$/, "")
      .replace("://localhost", "://127.0.0.1");
    return [{ source: "/api/:path*", destination: `${backendBase}/:path*` }];
  },
};

export default nextConfig;
