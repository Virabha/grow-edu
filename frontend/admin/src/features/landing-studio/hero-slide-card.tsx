"use client";

import type { ReactNode } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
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
import { FileUpload } from "@/components/ui/file-upload";
import { LinkTargetField } from "@/components/admin/link-target-field";
import { ICON_NAMES } from "@/features/cms/components/icon-picker";
import { emptyCard, type SlideDraft } from "./hero-slide";

export function HeroSlideCard({
  slide,
  index,
  total,
  errors = {},
  onChange,
  onMove,
  onRemove,
}: {
  slide: SlideDraft;
  index: number;
  total: number;
  errors?: Record<string, string>;
  onChange: (slide: SlideDraft) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  function patch(partial: Partial<SlideDraft>) {
    onChange({ ...slide, ...partial });
  }

  return (
    <article className="space-y-3 rounded-md border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Slide {index + 1}</p>
        <div className="flex gap-1">
          <Button type="button" size="icon" variant="ghost" className="size-8" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move slide up">
            <ChevronUp className="size-4" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="size-8" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Move slide down">
            <ChevronDown className="size-4" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="size-8 text-destructive" onClick={onRemove} aria-label="Remove slide">
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Badge" error={errors.badge}>
          <Input value={slide.badge} onChange={(e) => patch({ badge: e.target.value })} />
        </Labeled>
        <Labeled label="Accent" error={errors.accent}>
          <Input type="color" value={slide.accent || "#6366f1"} onChange={(e) => patch({ accent: e.target.value })} className="h-9 w-16 p-1" />
        </Labeled>
        <Labeled label="Heading" className="sm:col-span-2" error={errors.heading}>
          <Input
            value={slide.heading}
            placeholder="Career focused {rotate} courses"
            onChange={(e) => patch({ heading: e.target.value })}
          />
        </Labeled>
        <Labeled label="Rotating words" className="sm:col-span-2" error={errors.words}>
          <Input
            value={slide.words}
            placeholder="Professional, Business, Finance"
            onChange={(e) => patch({ words: e.target.value })}
          />
        </Labeled>
        <Labeled label="Subtitle" className="sm:col-span-2" error={errors.sub}>
          <Textarea value={slide.sub} onChange={(e) => patch({ sub: e.target.value })} />
        </Labeled>
        <Labeled label="Button text" error={errors.ctaText}>
          <Input value={slide.ctaText} onChange={(e) => patch({ ctaText: e.target.value })} />
        </Labeled>
        <Labeled label="Button link" error={errors.ctaLink}>
          <LinkTargetField value={slide.ctaLink} onChange={(ctaLink) => patch({ ctaLink })} />
        </Labeled>
        <Labeled label="Second button" error={errors.secondaryCtaText}>
          <Input value={slide.secondaryCtaText} onChange={(e) => patch({ secondaryCtaText: e.target.value })} />
        </Labeled>
        <Labeled label="Second link" error={errors.secondaryCtaLink}>
          <LinkTargetField value={slide.secondaryCtaLink} onChange={(secondaryCtaLink) => patch({ secondaryCtaLink })} />
        </Labeled>
        <Labeled label="Right side">
          <Select value={slide.mediaType} onValueChange={(mediaType: SlideDraft["mediaType"]) => patch({ mediaType })}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cards">Topic cards</SelectItem>
              <SelectItem value="image">Image</SelectItem>
              <SelectItem value="video">Video</SelectItem>
            </SelectContent>
          </Select>
        </Labeled>
        {slide.mediaType === "video" ? (
          <Labeled label="Video URL" error={errors.mediaUrl}>
            <Input value={slide.mediaUrl} onChange={(e) => patch({ mediaUrl: e.target.value })} placeholder="https://" />
          </Labeled>
        ) : null}
        {slide.mediaType === "image" ? (
          <Labeled label="Image" className="sm:col-span-2" error={errors.mediaUrl}>
            <FileUpload
              value={slide.mediaUrl || null}
              preview={slide.mediaUrl || undefined}
              folder="cms"
              cropAspect={4 / 3}
              aspectClassName="aspect-[4/3]"
              onUploadComplete={(_key, url) => patch({ mediaUrl: url })}
              onRemove={() => patch({ mediaUrl: "" })}
            />
          </Labeled>
        ) : null}
      </div>
      {slide.mediaType === "cards" ? (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Topic cards</p>
          {errors.cards ? <p className="text-xs text-destructive">{errors.cards}</p> : null}
          {slide.cards.map((card, cardIndex) => (
            <div key={cardIndex} className="grid gap-2 rounded-md bg-muted/40 p-2 sm:grid-cols-[140px_1fr_1fr_auto]">
              <Select
                value={card.iconName}
                onValueChange={(iconName) => {
                  const cards = slide.cards.map((item, i) => (i === cardIndex ? { ...item, iconName } : item));
                  patch({ cards });
                }}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ICON_NAMES.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="space-y-1">
              <Input
                value={card.title}
                placeholder="Title"
                onChange={(e) => {
                  const cards = slide.cards.map((item, i) =>
                    i === cardIndex ? { ...item, title: e.target.value } : item,
                  );
                  patch({ cards });
                }}
              />
              {errors[`cards.${cardIndex}.title`] ? (
                <p className="text-xs text-destructive">{errors[`cards.${cardIndex}.title`]}</p>
              ) : null}
              </div>
              <Input
                value={card.tags}
                placeholder="Tags, separated by commas"
                onChange={(e) => {
                  const cards = slide.cards.map((item, i) =>
                    i === cardIndex ? { ...item, tags: e.target.value } : item,
                  );
                  patch({ cards });
                }}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label="Remove card"
                onClick={() => patch({ cards: slide.cards.filter((_, i) => i !== cardIndex) })}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => patch({ cards: [...slide.cards, emptyCard()] })}>
            Add card
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function Labeled({
  label,
  children,
  className,
  error,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  error?: string;
}) {
  return (
    <div className={className ? `space-y-1.5 ${className}` : "space-y-1.5"}>
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
