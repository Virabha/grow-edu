"use client";

import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSiteSettingsAdmin, useUpsertSiteSetting } from "@/features/cms/hooks/use-cms";
import { getApiError } from "@/lib/api/errors";
import { HeroSlideCard } from "./hero-slide-card";
import {
  emptySlide,
  slidePayload,
  slidesFromConfig,
  starterSlides,
  statsFromConfig,
  type SlideDraft,
  type StatDraft,
} from "./hero-slide";
import { fieldErrors, heroSlidesSchema, scopedErrors } from "./landing-schema";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function HeroSlidesForm() {
  const { data: settings = [], isLoading } = useSiteSettingsAdmin();
  const upsert = useUpsertSiteSetting();
  const stored = asRecord(settings.find((setting) => setting.key === "heroConfig")?.value);
  const [slides, setSlides] = useState<SlideDraft[] | null>(null);
  const [stats, setStats] = useState<StatDraft[] | null>(null);
  const [trendTitle, setTrendTitle] = useState<string | null>(null);
  const [trendDetail, setTrendDetail] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const slideRows = slides ?? slidesFromConfig(stored.slides);
  const statRows = stats ?? statsFromConfig(stored.stats);
  const trendHeading = trendTitle ?? str(stored.trendTitle);
  const trendBody = trendDetail ?? str(stored.trendDetail);

  function move(index: number, direction: -1 | 1) {
    const next = [...slideRows];
    const target = index + direction;
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    setSlides(next);
  }

  function edit(apply: () => void) {
    apply();
  }

  const slideDraft = {
    slides: slideRows,
    stats: statRows,
    trendTitle: trendHeading,
    trendDetail: trendBody,
  };

  const slideSignature = JSON.stringify(slideDraft);
  useEffect(() => {
    if (!checked) return;
    const parsed = heroSlidesSchema.safeParse(JSON.parse(slideSignature));
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
  }, [checked, slideSignature]);

  async function save() {
    const parsed = heroSlidesSchema.safeParse(slideDraft);
    if (!parsed.success) {
      setChecked(true);
      setErrors(fieldErrors(parsed.error));
      toast.error("Fix the highlighted fields before saving");
      return;
    }
    setChecked(false);
    setErrors({});
    try {
      await upsert.mutateAsync({
        key: "heroConfig",
        value: {
          ...stored,
          slides: slideRows.map(slidePayload).filter((slide) => slide.heading),
          stats: statRows.filter((stat) => stat.value.trim() && stat.label.trim()),
          trendTitle: trendHeading.trim(),
          trendDetail: trendBody.trim(),
        },
      });
      setSlides(null);
      setStats(null);
      setTrendTitle(null);
      setTrendDetail(null);
      toast.success("Hero slides saved");
    } catch (err) {
      toast.error(getApiError(err, "Could not save slides").message);
    }
  }

  if (isLoading) return null;

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Showcase slides</p>
          <p className="text-xs text-muted-foreground">
            When slides are saved, the homepage hero rotates through them. Use {"{rotate}"} in a heading to swap the words.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => edit(() => setSlides(starterSlides()))}
        >
          Load showcase template
        </Button>
      </div>

      {errors.slides ? <p className="text-xs text-destructive">{errors.slides}</p> : null}

      {slideRows.map((slide, index) => (
        <HeroSlideCard
          key={index}
          slide={slide}
          index={index}
          total={slideRows.length}
          errors={scopedErrors(errors, `slides.${index}`)}
          onChange={(next) => edit(() => setSlides(slideRows.map((item, i) => (i === index ? next : item))))}
          onMove={(direction) => edit(() => move(index, direction))}
          onRemove={() => edit(() => setSlides(slideRows.filter((_, i) => i !== index)))}
        />
      ))}

      <Button type="button" size="sm" variant="outline" onClick={() => edit(() => setSlides([...slideRows, emptySlide()]))}>
        Add slide
      </Button>

      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-sm font-medium">Hero numbers</p>
        {errors.stats ? <p className="text-xs text-destructive">{errors.stats}</p> : null}
        {statRows.map((stat, index) => (
          <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <div className="space-y-1">
              <Input
                value={stat.value}
                placeholder="50,000+"
                onChange={(e) =>
                  edit(() =>
                    setStats(statRows.map((item, i) => (i === index ? { ...item, value: e.target.value } : item))),
                  )
                }
              />
              {errors[`stats.${index}.value`] ? (
                <p className="text-xs text-destructive">{errors[`stats.${index}.value`]}</p>
              ) : null}
            </div>
            <div className="space-y-1">
              <Input
                value={stat.label}
                placeholder="Students"
                onChange={(e) =>
                  edit(() =>
                    setStats(statRows.map((item, i) => (i === index ? { ...item, label: e.target.value } : item))),
                  )
                }
              />
              {errors[`stats.${index}.label`] ? (
                <p className="text-xs text-destructive">{errors[`stats.${index}.label`]}</p>
              ) : null}
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => edit(() => setStats(statRows.filter((_, i) => i !== index)))}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => edit(() => setStats([...statRows, { value: "", label: "" }]))}
        >
          Add number
        </Button>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Corner label</Label>
            <Input value={trendHeading} onChange={(e) => edit(() => setTrendTitle(e.target.value))} />
            {errors.trendTitle ? <p className="text-xs text-destructive">{errors.trendTitle}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Corner detail</Label>
            <Input value={trendBody} onChange={(e) => edit(() => setTrendDetail(e.target.value))} />
            {errors.trendDetail ? <p className="text-xs text-destructive">{errors.trendDetail}</p> : null}
          </div>
        </div>
      </div>

      <Button size="sm" onClick={() => void save()} disabled={upsert.isLoading}>
        {upsert.isLoading ? "Saving…" : "Save slides"}
      </Button>
    </div>
  );
}
