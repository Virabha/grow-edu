"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useResourceList,
  useUpdateResource,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";

function asRecord(value: unknown): Record<string, string> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(value)) {
    if (typeof val === "string") out[key] = val;
  }
  return out;
}

const EXTRA_FIELDS: Record<string, { key: string; label: string; area?: boolean }[]> = {
  categories: [{ key: "rowAction", label: "Row action" }],
  services: [{ key: "rowAction", label: "Row action" }],
  courses: [
    { key: "libraryKicker", label: "Library kicker" },
    { key: "libraryTitle", label: "Library title" },
    { key: "libraryActionLabel", label: "Library link label" },
    { key: "libraryActionHref", label: "Library link" },
  ],
  coding: [
    { key: "guestTitle", label: "Guest title" },
    { key: "guestBody", label: "Guest text", area: true },
    { key: "guestCta", label: "Guest button" },
    { key: "guestHref", label: "Guest link" },
  ],
};

function HeadlineRow({
  row,
  onSave,
  saving,
}: {
  row: ResourceRow;
  onSave: (id: string, body: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const config = asRecord(row.config);
  const [name, setName] = React.useState(String(row.name ?? ""));
  const [subtitle, setSubtitle] = React.useState(String(row.subtitle ?? ""));
  const [kicker, setKicker] = React.useState(config.kicker ?? "");
  const [actionLabel, setActionLabel] = React.useState(config.actionLabel ?? "");
  const [actionHref, setActionHref] = React.useState(config.actionHref ?? "");
  const extras = EXTRA_FIELDS[String(row.key)] ?? [];
  const [extra, setExtra] = React.useState<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    for (const field of extras) next[field.key] = config[field.key] ?? "";
    return next;
  });

  return (
    <article className="space-y-3 rounded-md border border-border bg-card p-3">
      <p className="font-mono text-[11px] text-muted-foreground">{String(row.key)}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Kicker</Label>
          <Input value={kicker} onChange={(e) => setKicker(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Title</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Subtitle</Label>
          <Textarea value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Link label</Label>
          <Input value={actionLabel} onChange={(e) => setActionLabel(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Link URL</Label>
          <Input value={actionHref} onChange={(e) => setActionHref(e.target.value)} />
        </div>
        {extras.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label>{field.label}</Label>
            {field.area ? (
              <Textarea
                value={extra[field.key] ?? ""}
                onChange={(e) => setExtra({ ...extra, [field.key]: e.target.value })}
              />
            ) : (
              <Input
                value={extra[field.key] ?? ""}
                onChange={(e) => setExtra({ ...extra, [field.key]: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
      <Button
        size="sm"
        disabled={saving}
        onClick={() =>
          onSave(String(row.id), {
            name,
            subtitle,
            config: {
              ...config,
              kicker,
              actionLabel,
              actionHref,
              ...extra,
            },
          })
        }
      >
        Save
      </Button>
    </article>
  );
}

export function HeadlinesSection() {
  const { data, isLoading, isError, error, refetch } = useResourceList("home-sections", {
    limit: 50,
    sort: "displayOrder",
    order: "asc",
  });
  const update = useUpdateResource("home-sections");
  const rows = data?.data ?? [];

  if (isError) {
    return (
      <EmptyState
        title="Could not load headlines"
        description={getApiError(error, "Try again.").message}
        action={{ label: "Retry", onClick: () => void refetch() }}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No home sections"
        description="Run pnpm seed:site-chrome in the backend to create section headlines."
      />
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <HeadlineRow
          key={String(row.id)}
          row={row}
          saving={update.isLoading}
          onSave={(id, body) =>
            update.mutate(
              { id, ...body },
              {
                onSuccess: () => toast.success("Saved"),
                onError: (err) =>
                  toast.error(getApiError(err, "Could not save").message),
              },
            )
          }
        />
      ))}
    </div>
  );
}
