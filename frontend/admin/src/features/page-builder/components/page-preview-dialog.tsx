'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import type { Page, PageBlock, SectionTemplate } from '../types';
import { normalizePageBlocks } from '../types';

function HeroWireframe() {
  return (
    <div className="flex flex-col items-center gap-3 bg-muted/40 px-4 py-10">
      <div className="h-2.5 w-56 rounded bg-muted-foreground/25" />
      <div className="h-1.5 w-72 rounded bg-muted-foreground/15" />
      <div className="mt-2 flex gap-2">
        <div className="h-7 w-24 rounded bg-muted-foreground/25" />
        <div className="h-7 w-24 rounded border border-muted-foreground/20" />
      </div>
    </div>
  );
}

function FeaturesWireframe() {
  return (
    <div className="grid grid-cols-3 gap-3 bg-background px-4 py-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-1.5 rounded-md border p-3">
          <div className="h-5 w-5 rounded bg-muted-foreground/20" />
          <div className="h-1.5 w-16 rounded bg-muted-foreground/25" />
          <div className="h-1 w-full rounded bg-muted-foreground/10" />
          <div className="h-1 w-4/5 rounded bg-muted-foreground/10" />
        </div>
      ))}
    </div>
  );
}

function TestimonialsWireframe() {
  return (
    <div className="grid grid-cols-2 gap-3 bg-muted/20 px-4 py-6">
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-1.5 rounded-md border bg-card p-3">
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4].map((s) => (
              <div key={s} className="h-3 w-3 rounded-sm bg-muted-foreground/30" />
            ))}
          </div>
          <div className="h-1 w-full rounded bg-muted-foreground/10" />
          <div className="h-1 w-4/5 rounded bg-muted-foreground/10" />
          <div className="mt-1 flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-muted-foreground/20" />
            <div className="h-1.5 w-16 rounded bg-muted-foreground/20" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PricingWireframe() {
  return (
    <div className="grid grid-cols-3 gap-3 bg-background px-4 py-6">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`flex flex-col gap-1.5 rounded-md border p-3${i === 1 ? ' border-primary/50 shadow-sm' : ''}`}
        >
          <div className="h-1.5 w-12 rounded bg-muted-foreground/20" />
          <div className="h-3 w-16 rounded bg-muted-foreground/30" />
          <div className="h-1 w-full rounded bg-muted-foreground/10" />
          <div className="h-1 w-3/4 rounded bg-muted-foreground/10" />
          <div className="mt-1 h-6 w-full rounded bg-muted-foreground/20" />
        </div>
      ))}
    </div>
  );
}

function FaqWireframe() {
  return (
    <div className="flex flex-col divide-y bg-background px-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center justify-between py-3">
          <div className="h-1.5 w-48 rounded bg-muted-foreground/20" />
          <div className="h-3.5 w-3.5 rounded-sm bg-muted-foreground/20" />
        </div>
      ))}
    </div>
  );
}

function CtaWireframe() {
  return (
    <div className="flex flex-col items-center gap-2 bg-primary/10 px-4 py-8">
      <div className="h-2 w-48 rounded bg-muted-foreground/30" />
      <div className="h-1.5 w-32 rounded bg-muted-foreground/15" />
      <div className="mt-1 h-7 w-28 rounded bg-primary/40" />
    </div>
  );
}

function TextWireframe() {
  return (
    <div className="flex flex-col gap-1.5 bg-background px-8 py-6">
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className={`h-1 rounded bg-muted-foreground/20${i === 4 ? ' w-2/3' : ' w-full'}`}
        />
      ))}
    </div>
  );
}

function ImageWireframe() {
  return (
    <div className="flex items-center justify-center bg-muted/30 py-10">
      <div className="flex h-20 w-32 flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-muted-foreground/30">
        <div className="h-5 w-5 rounded-sm bg-muted-foreground/20" />
        <div className="h-1 w-10 rounded bg-muted-foreground/15" />
      </div>
    </div>
  );
}

const WIREFRAMES: Record<string, React.ComponentType> = {
  HERO: HeroWireframe,
  FEATURES: FeaturesWireframe,
  TESTIMONIALS: TestimonialsWireframe,
  PRICING: PricingWireframe,
  FAQ: FaqWireframe,
  CTA: CtaWireframe,
  TEXT: TextWireframe,
  IMAGE: ImageWireframe,
};

function BlockPreviewRow({
  block,
  template,
}: {
  block: PageBlock;
  template: SectionTemplate | undefined;
}) {
  const Wireframe = WIREFRAMES[block.kind];
  return (
    <div className="overflow-hidden border-b last:border-b-0">
      <div className="flex items-baseline gap-2 bg-muted/30 px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {block.kind}
        </span>
        {template !== undefined && (
          <span className="text-[11px] text-muted-foreground">
            {template.description}
          </span>
        )}
      </div>
      {Wireframe !== undefined ? (
        <Wireframe />
      ) : (
        <div className="flex items-center justify-center py-8 bg-muted/10">
          <span className="text-xs text-muted-foreground">{block.kind}</span>
        </div>
      )}
    </div>
  );
}

interface PagePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: Page;
  templates: SectionTemplate[];
}

export function PagePreviewDialog({
  open,
  onOpenChange,
  page,
  templates,
}: PagePreviewDialogProps) {
  const templateMap = new Map(templates.map((t) => [t.id, t]));

  const visibleBlocks = normalizePageBlocks(page.blocks)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter((b) => b.visible);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Preview — {page.title}</DialogTitle>
          <p className="text-xs text-muted-foreground">
            /{page.slug} &middot;{' '}
            {page.status === 'DRAFT' ? 'Draft (not yet live)' : 'Published'}
          </p>
        </DialogHeader>

        {visibleBlocks.length === 0 ? (
          <EmptyState
            title="No visible sections"
            description="Add sections and mark them visible to see how the page will look."
            className="py-10"
          />
        ) : (
          <div className="overflow-hidden rounded-md border">
            {visibleBlocks.map((block, i) => (
              <BlockPreviewRow
                key={`${block.kind}-${i}`}
                block={block}
                template={templateMap.get(block.kind)}
              />
            ))}
          </div>
        )}

        {visibleBlocks.length > 0 && page.status === 'DRAFT' && (
          <p className="text-xs text-muted-foreground">
            Sections above will go live once you publish this page.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
