'use client';

import * as React from 'react';
import { ChevronDown, ChevronUp, Layers, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { PageBlock, SectionTemplate } from '../types';
import { normalizePageBlocks } from '../types';

interface BlocksEditorProps {
  blocks: PageBlock[];
  templates: SectionTemplate[];
  templatesLoading: boolean;
  saving: boolean;
  onBlocksChange: (blocks: PageBlock[]) => void;
}

export function BlocksEditor({
  blocks,
  templates,
  templatesLoading,
  saving,
  onBlocksChange,
}: BlocksEditorProps) {
  const [filter, setFilter] = React.useState('');

  const sorted = [...normalizePageBlocks(blocks)].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );

  const filteredTemplates = templates.filter(
    (t) =>
      !filter ||
      t.name.toLowerCase().includes(filter.toLowerCase()) ||
      t.group.toLowerCase().includes(filter.toLowerCase()),
  );
  const groups = Array.from(new Set(filteredTemplates.map((t) => t.group)));

  function moveUp(index: number) {
    if (index === 0) return;
    const prev = sorted[index - 1];
    const curr = sorted[index];
    if (prev === undefined || curr === undefined) return;
    const next = sorted.map((b, i) => {
      if (i === index - 1) return { ...b, displayOrder: curr.displayOrder };
      if (i === index) return { ...b, displayOrder: prev.displayOrder };
      return b;
    });
    onBlocksChange(next);
  }

  function moveDown(index: number) {
    if (index === sorted.length - 1) return;
    const curr = sorted[index];
    const next_ = sorted[index + 1];
    if (curr === undefined || next_ === undefined) return;
    const next = sorted.map((b, i) => {
      if (i === index) return { ...b, displayOrder: next_.displayOrder };
      if (i === index + 1) return { ...b, displayOrder: curr.displayOrder };
      return b;
    });
    onBlocksChange(next);
  }

  function toggleVisible(index: number) {
    const next = sorted.map((b, i) => (i === index ? { ...b, visible: !b.visible } : b));
    onBlocksChange(next);
  }

  function removeBlock(index: number) {
    const next = sorted
      .filter((_, i) => i !== index)
      .map((b, i) => ({ ...b, displayOrder: i }));
    onBlocksChange(next);
  }

  function addBlock(template: SectionTemplate) {
    const maxOrder =
      sorted.length > 0
        ? Math.max(...sorted.map((b) => b.displayOrder)) + 1
        : 0;
    onBlocksChange([
      ...sorted,
      { kind: template.id, displayOrder: maxOrder, visible: true, config: {} },
    ]);
  }

  return (
    <div className="space-y-4">
      {sorted.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Add one from the library below."
          className="py-6"
        />
      ) : (
        <ul className="space-y-2" aria-label="Page sections">
          {sorted.map((block, index) => (
            <li
              key={`${block.kind}-${index}`}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-2',
                !block.visible && 'opacity-50',
              )}
            >
              <Layers className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="flex-1 text-sm font-medium">
                {block.kind.charAt(0) + block.kind.slice(1).toLowerCase()}
              </span>
              <Switch
                checked={block.visible}
                onCheckedChange={() => toggleVisible(index)}
                disabled={saving}
                aria-label={block.visible ? 'Hide section' : 'Show section'}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => moveUp(index)}
                disabled={index === 0 || saving}
                aria-label="Move up"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => moveDown(index)}
                disabled={index === sorted.length - 1 || saving}
                aria-label="Move down"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => removeBlock(index)}
                disabled={saving}
                aria-label="Remove section"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t pt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Section library
        </h3>
        <div className="relative mb-3 max-w-[220px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter sections…"
            className="h-8 pl-8 text-sm"
            aria-label="Filter sections"
          />
        </div>
        {templatesLoading ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-md" />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <EmptyState
            title="No sections match"
            description="Try a different search term."
            className="py-4"
          />
        ) : (
          groups.map((group) => (
            <div key={group} className="mb-3">
              <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {group}
              </h4>
              <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTemplates
                  .filter((t) => t.group === group)
                  .map((template) => (
                    <div
                      key={template.id}
                      className="flex items-center justify-between gap-2 rounded-md border p-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{template.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {template.description}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={() => addBlock(template)}
                        disabled={saving}
                        aria-label={`Add ${template.name}`}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
