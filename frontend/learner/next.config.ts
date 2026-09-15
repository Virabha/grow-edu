import type { NextConfig } from "next";

const cacheBuster =
  process.env.RAILWAY_GIT_COMMIT_SHA ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.SOURCE_VERSION ??
  String(Date.now());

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
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.s3.*.amazonaws.com" },
      { protocol: "https", hostname: "*.amazonaws.com" },
      { protocol: "https", hostname: "*.b-cdn.net" },
      { protocol: "https", hostname: "*.bunny.net" },
      { protocol: "https", hostname: "drive.google.com" },
    ],
  },
  async redirects() {
    return [{ source: "/about", destination: "/about-us", permanent: false }];
  },
  async rewrites() {
    const backendBase = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:6000"
    ).replace(/\/$/, "");
    return [{ source: "/api/:path*", destination: `${backendBase}/:path*` }];
  },
};

export default nextConfig;
