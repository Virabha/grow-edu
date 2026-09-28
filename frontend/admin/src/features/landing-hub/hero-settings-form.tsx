"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { useSiteSettingsAdmin, useUpsertSiteSetting } from "@/features/cms/hooks/use-cms";
import { getApiError } from "@/lib/api/errors";
import { fieldErrors, heroSettingsSchema } from "@/features/landing-studio/landing-schema";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStr(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

export function HeroSettingsForm() {
  const { data: settings = [], isLoading } = useSiteSettingsAdmin();
  const upsert = useUpsertSiteSetting();
  const heroImageRef = React.useRef<FileUploadHandle>(null);
  const stored = asRecord(settings.find((s) => s.key === "heroConfig")?.value);
  const [draft, setDraft] = React.useState<Record<string, string> | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [checked, setChecked] = React.useState(false);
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

  const heroSignature = JSON.stringify(current);
  React.useEffect(() => {
    if (!checked) return;
    const parsed = heroSettingsSchema.safeParse(JSON.parse(heroSignature) as typeof current);
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
  }, [checked, heroSignature]);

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
          <FieldError message={errors.kicker} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="hero-headline">Headline</Label>
          <Input
            id="hero-headline"
            value={current.headline}
            onChange={(e) => setField("headline", e.target.value)}
          />
          <FieldError message={errors.headline} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="hero-subtitle">Subtitle</Label>
          <Textarea
            id="hero-subtitle"
            value={current.subtitle}
            onChange={(e) => setField("subtitle", e.target.value)}
          />
          <FieldError message={errors.subtitle} />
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
          <FieldError message={errors.heroImageUrl} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-video">Demo video URL</Label>
          <Input
            id="hero-video"
            value={current.demoVideoUrl}
            onChange={(e) => setField("demoVideoUrl", e.target.value)}
          />
          <FieldError message={errors.demoVideoUrl} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-media">Media type</Label>
          <Select value={current.mediaType || "image"} onValueChange={(value) => setField("mediaType", value)}>
            <SelectTrigger id="hero-media" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image">Image</SelectItem>
              <SelectItem value="video">Video</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-search-ph">Search placeholder</Label>
          <Input
            id="hero-search-ph"
            value={current.searchPlaceholder}
            onChange={(e) => setField("searchPlaceholder", e.target.value)}
          />
          <FieldError message={errors.searchPlaceholder} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hero-search-btn">Search button</Label>
          <Input
            id="hero-search-btn"
            value={current.searchButtonLabel}
            onChange={(e) => setField("searchButtonLabel", e.target.value)}
          />
          <FieldError message={errors.searchButtonLabel} />
        </div>
      </div>
      <Button
        size="sm"
        disabled={upsert.isLoading}
        onClick={async () => {
          try {
            const uploaded = (await heroImageRef.current?.flushUpload()) ?? null;
            const heroImageUrl = uploaded?.url ?? current.heroImageUrl;
            const parsed = heroSettingsSchema.safeParse({ ...current, heroImageUrl });
            if (!parsed.success) {
              setChecked(true);
              setErrors(fieldErrors(parsed.error));
              toast.error("Fix the highlighted fields before saving");
              return;
            }
            setChecked(false);
            setErrors({});
            await upsert.mutateAsync({
              key: "heroConfig",
              value: { ...stored, ...current, heroImageUrl },
            });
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
