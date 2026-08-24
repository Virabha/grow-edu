import { Injectable, Logger } from '@nestjs/common';

export const REVALIDATE_TAGS = {
  siteConfig: 'site-config',
  testimonials: 'cms-testimonials',
  homeSections: 'cms-home-sections',
  blog: 'cms-blog',
  contentBlocks: 'cms-content-blocks',
  pages: 'cms-pages',
} as const;

export type RevalidateTag = (typeof REVALIDATE_TAGS)[keyof typeof REVALIDATE_TAGS];

@Injectable()
export class RevalidationService {
  private readonly logger = new Logger(RevalidationService.name);

  private get endpoint(): string | null {
    const base = process.env.LEARNER_URL;
    if (!base) return null;
    return `${base.replace(/\/$/, '')}/revalidate`;
  }

  trigger(...tags: RevalidateTag[]): void {
    const endpoint = this.endpoint;
    const secret = process.env.REVALIDATE_SECRET;

    if (!endpoint || !secret) return;

    void fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ tags }),
    })
      .then((res) => {
        if (!res.ok) {
          this.logger.warn(`Revalidation returned ${res.status} for [${tags.join(', ')}]`);
        }
      })
      .catch((err: Error) => {
        this.logger.warn(`Revalidation request failed: ${err.message}`);
      });
  }
}
