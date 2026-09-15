"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import { uploadFile } from "@/lib/api/upload";
import type { RichNode } from "@/lib/rich-document";

type Config = Record<string, unknown>;

interface FieldSpec {
  key: string;
  label: string;
  type: "text" | "textarea" | "url" | "image";
  placeholder?: string;
}

const FIELDS: Record<string, FieldSpec[]> = {
  HERO: [
    { key: "headline", label: "Headline", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "textarea" },
    { key: "ctaLabel", label: "Button label", type: "text" },
    { key: "ctaUrl", label: "Button link", type: "url", placeholder: "/batches" },
  ],
  CTA: [
    { key: "headline", label: "Headline", type: "text" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "ctaLabel", label: "Button label", type: "text" },
    { key: "ctaUrl", label: "Button link", type: "url", placeholder: "/register" },
  ],
  FEATURES: [
    { key: "title", label: "Title", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "textarea" },
  ],
  TESTIMONIALS: [{ key: "title", label: "Title", type: "text" }],
  PRICING: [
    { key: "title", label: "Title", type: "text" },
    { key: "subtitle", label: "Subtitle", type: "textarea" },
  ],
  FAQ: [{ key: "title", label: "Title", type: "text" }],
  TEXT: [{ key: "title", label: "Title", type: "text" }],
  IMAGE: [
    { key: "src", label: "Image", type: "image" },
    { key: "alt", label: "Alt text", type: "text" },
    { key: "caption", label: "Caption", type: "text" },
  ],
};

const RICH_BODY_KINDS = new Set(["TEXT", "HERO", "CTA", "FEATURES", "PRICING", "FAQ", "TESTIMONIALS"]);

const EMPTY_BODY: RichNode[] = [{ type: "p", children: [{ text: "" }] }];

function str(config: Config, key: string): string {
  const value = config[key];
  return typeof value === "string" ? value : "";
}

function richBody(config: Config): RichNode[] {
  const value = config.bodyRich;
  return Array.isArray(value) && value.length > 0 ? (value as RichNode[]) : EMPTY_BODY;
}

export function BlockConfigEditor({
  kind,
  config,
  disabled,
  onChange,
}: {
  kind: string;
  config: Config;
  disabled?: boolean;
  onChange: (config: Config) => void;
}) {
  const fields = FIELDS[kind] ?? [];
  const set = (key: string, value: unknown) => onChange({ ...config, [key]: value });
  const imageRef = React.useRef<FileUploadHandle>(null);
  const [hasPendingImage, setHasPendingImage] = React.useState(false);
  const [imageKey, setImageKey] = React.useState(0);

  return (
    <div className="space-y-4 border-t border-border bg-muted/20 px-3 py-4">
      {fields.length === 0 && !RICH_BODY_KINDS.has(kind) && (
        <p className="text-xs text-muted-foreground">
          This section has no editable settings.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `${kind}-${field.key}`;

          if (field.type === "image") {
            return (
              <div key={field.key} className="space-y-1.5 sm:col-span-2">
                <Label>{field.label}</Label>
                <FileUpload
                  key={imageKey}
                  ref={imageRef}
                  preview={str(config, field.key) || null}
                  value={str(config, field.key) || null}
                  onUploadComplete={(_key, url) => set(field.key, url)}
                  onRemove={() => {
                    set(field.key, "");
                    setHasPendingImage(false);
                  }}
                  onPendingFile={(file) => setHasPendingImage(!!file)}
                  folder="misc"
                  label="Upload image"
                  className="w-full"
                  cropAspect={16 / 9}
                  deferUpload
                />
                {hasPendingImage && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={async () => {
                        try {
                          const result = await imageRef.current?.flushUpload();
                          if (result) {
                            set(field.key, result.url);
                            setHasPendingImage(false);
                          }
                        } catch {}
                      }}
                    >
                      Use image
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setHasPendingImage(false);
                        setImageKey((k) => k + 1);
                      }}
                    >
                      Discard
                    </Button>
                  </div>
                )}
              </div>
            );
          }

          if (field.type === "textarea") {
            return (
              <div key={field.key} className="space-y-1.5 sm:col-span-2">
                <Label htmlFor={id}>{field.label}</Label>
                <Textarea
                  id={id}
                  rows={2}
                  disabled={disabled}
                  value={str(config, field.key)}
                  placeholder={field.placeholder}
                  onChange={(e) => set(field.key, e.target.value)}
                />
              </div>
            );
          }

          return (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={id}>{field.label}</Label>
              <Input
                id={id}
                className="h-9"
                disabled={disabled}
                value={str(config, field.key)}
                placeholder={field.placeholder}
                onChange={(e) => set(field.key, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      {RICH_BODY_KINDS.has(kind) && (
        <div className="space-y-1.5">
          <Label>Body content</Label>
          <RichEditor
            value={richBody(config)}
            disabled={disabled}
            onChange={(value) => set("bodyRich", value)}
            uploadImage={(file) => uploadFile(file, "misc")}
            placeholder="Rich content — text, images, video and file attachments…"
            maxHeightClassName="max-h-[40vh]"
          />
        </div>
      )}
    </div>
  );
}
