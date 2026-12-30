const OPTIMIZED_HOSTS = [
  ".b-cdn.net",
  ".bunny.net",
  ".amazonaws.com",
  "storage.bunnycdn.com",
  "images.unsplash.com",
];

export function canOptimize(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const { protocol, hostname } = new URL(src);
    if (protocol !== "https:") return false;
    return OPTIMIZED_HOSTS.some((host) =>
      host.startsWith(".") ? hostname.endsWith(host) : hostname === host || hostname.endsWith(`.${host}`),
    );
  } catch {
    return false;
  }
}

export function isExternalHref(href: string): boolean {
  return /^(https?:)?\/\//i.test(href) || /^(mailto|tel):/i.test(href);
}
