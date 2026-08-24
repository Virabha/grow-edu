import type { NextConfig } from "next";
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
            {
                protocol: "https",
                hostname: "**",
            },
        ],
    },
    async rewrites() {
        const backendBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
        // Prefer 127.0.0.1 so Node/undici does not hit IPv6 (::1) quirks on Windows.
        const proxyBase = backendBase.replace("://localhost", "://127.0.0.1");
        console.log(`[next.config] /api rewrite → ${proxyBase}/:path*`);
        return [
            {
                source: "/api/:path*",
                destination: `${proxyBase}/:path*`,
            },
        ];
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
                destination: "/learner/courses",
                permanent: true,
            },
        ];
    },
};
export default nextConfig;
