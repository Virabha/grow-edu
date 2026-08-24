export const TESTIMONIALS_TAG = "cms-testimonials";
export const HOME_SECTIONS_TAG = "cms-home-sections";

export interface PublicTestimonial {
  testimonialId: string;
  name: string;
  role: string | null;
  company: string | null;
  rating: number;
  text: string;
  course: string | null;
  avatarUrl: string | null;
}

export interface PublicHomeSection {
  id: string;
  key: string;
  name: string | null;
  subtitle: string | null;
  displayOrder: number;
  isVisible: boolean;
}

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");
}

async function fetchPublic<T>(path: string, tag: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${apiBase()}${path}`, {
      next: { tags: [tag], revalidate: 3600 },
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export function getTestimonials(): Promise<PublicTestimonial[]> {
  return fetchPublic<PublicTestimonial[]>("/cms/testimonials", TESTIMONIALS_TAG, []);
}

export function getHomeSections(): Promise<PublicHomeSection[]> {
  return fetchPublic<PublicHomeSection[]>("/home-sections/public", HOME_SECTIONS_TAG, []);
}
