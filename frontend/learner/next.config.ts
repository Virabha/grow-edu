import type { NextConfig } from "next";

const cacheBuster =
  process.env.RAILWAY_GIT_COMMIT_SHA ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.SOURCE_VERSION ??
  String(Date.now());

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
  // Pin the workspace root to THIS app.
  // Next.js otherwise infers a root by walking up looking for lockfiles, and
  // picking the wrong one resolves PostCSS/Tailwind from the wrong
  // node_modules — which made Turbopack panic on globals.css. Keep this even
  // though the repo-root workspace that first caused it has been removed.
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
        source: "/live-class/:batchId/:sessionId",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=*, microphone=*, display-capture=*, fullscreen=*, autoplay=*, geolocation=()",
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
    ];
  },
  async rewrites() {
    const backendBase = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:6000"
    ).replace(/\/$/, "");
    return [{ source: "/api/:path*", destination: `${backendBase}/:path*` }];
  },
};

export default nextConfig;
