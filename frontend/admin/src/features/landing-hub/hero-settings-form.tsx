"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { useSiteSettingsAdmin, useUpsertSiteSetting } from "@/features/cms/hooks/use-cms";
import { getApiError } from "@/lib/api/errors";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStr(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function HeroSettingsForm() {
  const { data: settings = [], isLoading } = useSiteSettingsAdmin();
  const upsert = useUpsertSiteSetting();
  const heroImageRef = React.useRef<FileUploadHandle>(null);
  const stored = asRecord(settings.find((s) => s.key === "heroConfig")?.value);
  const [draft, setDraft] = React.useState<Record<string, string> | null>(null);
  const current = draft ?? {
    headline: asStr(stored.headline),
    subtitle: asStr(stored.subtitle),
    kicker: asStr(stored.kicker),
    heroImageUrl: asStr(stored.heroImageUrl),
    demoVideoUrl: asStr(stored.demoVideoUrl),
    mediaType: asStr(stored.mediaType) || "image",
    searchPlaceholder: asStr(stored.searchPlaceholder),
    searchButtonLabel: asStr(stored.searchButtonLabel),
  };

  function setField(key: string, value: string) {
    setDraft({ ...current, [key]: value });
  }

  if (isLoading) {
    return <Skeleton className="h-48 w-full rounded-md" />;
  }

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="hero-kicker">Kicker</Label>
          <Input
            id="hero-kicker"
            value={current.kicker}
            onChange={(e) => setField("kicker", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="hero-headline">Headline</Label>
          <Input
            id="hero-headline"
            value={current.headline}
            onChange={(e) => setField("headline", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="hero-subtitle">Subtitle</Label>
          <Textarea
            id="hero-subtitle"
            value={current.subtitle}
            onChange={(e) => setField("subtitle", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Hero image</Label>
          <FileUpload
            ref={heroImageRef}
            value={current.heroImageUrl || null}
            deferUpload
            cropAspect={21 / 9}
            aspectClassName="aspect-[21/9]"
            onUploadComplete={(_key, url) => setField("heroImageUrl", url)}
            onRemove={() => setField("heroImageUrl", "")}
            preview={current.heroImageUrl || undefined}
            folder="cms"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-video">Demo video URL</Label>
          <Input
            id="hero-video"
            value={current.demoVideoUrl}
            onChange={(e) => setField("demoVideoUrl", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-media">Media type</Label>
          <Input
            id="hero-media"
            value={current.mediaType}
            onChange={(e) => setField("mediaType", e.target.value)}
            placeholder="image or video"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-search-ph">Search placeholder</Label>
          <Input
            id="hero-search-ph"
            value={current.searchPlaceholder}
            onChange={(e) => setField("searchPlaceholder", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-search-btn">Search button</Label>
          <Input
            id="hero-search-btn"
            value={current.searchButtonLabel}
            onChange={(e) => setField("searchButtonLabel", e.target.value)}
          />
        </div>
      </div>
      <Button
        size="sm"
        disabled={upsert.isLoading}
        onClick={async () => {
          try {
            const uploaded = (await heroImageRef.current?.flushUpload()) ?? null;
            const heroImageUrl = uploaded?.url ?? current.heroImageUrl;
            await upsert.mutateAsync({ key: "heroConfig", value: { ...current, heroImageUrl } });
            if (uploaded) setField("heroImageUrl", uploaded.url);
            setDraft(null);
            toast.success("Hero saved");
          } catch (err) {
            toast.error(getApiError(err, "Could not save").message);
          }
        }}
      >
        Save hero
      </Button>
    </div>
  );
}
