"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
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
import { AsyncMultiSelect, type AsyncMultiSelectOption } from "@/components/ui/async-multi-select";
import { LinkTargetField } from "@/components/admin/link-target-field";
import { categoriesApi } from "@/lib/api/services/categories";
import { batchesApi } from "@/features/batches/api/batches.api";
import { useUpdateResource, type ResourceRow } from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";
import type { CopyDraft, FeaturedPick } from "./section-meta";
import { errorFor, fieldErrors, sectionCopySchema } from "./landing-schema";

const COURSE_EXTRAS = [
  ["libraryKicker", "Second rail kicker"],
  ["libraryTitle", "Second rail title"],
  ["libraryActionLabel", "Second rail link label"],
] as const;

const CODING_EXTRAS = [
  ["guestTitle", "Guest title"],
  ["guestBody", "Guest text"],
  ["guestCta", "Guest button"],
] as const;

function asConfig(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

function idList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function featuredFrom(value: unknown): FeaturedPick[] {
  if (!Array.isArray(value)) return [];
  const picks: FeaturedPick[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const slug = str(row.slug);
    const title = str(row.title);
    if (!slug || !title) continue;
    picks.push({
      batchId: str(row.batchId) || slug,
      slug,
      title,
      thumbnail: typeof row.thumbnail === "string" ? row.thumbnail : null,
      deliveryMode: str(row.deliveryMode),
      categoryId: typeof row.categoryId === "string" ? row.categoryId : null,
    });
  }
  return picks;
}

function fromRow(row: ResourceRow): CopyDraft {
  const config = asConfig(row.config);
  const extras: Record<string, string> = {};
  for (const [key] of [...COURSE_EXTRAS, ...CODING_EXTRAS, ["libraryActionHref", ""]]) {
    extras[key] = str(config[key]);
  }
  extras.guestHref = str(config.guestHref);
  return {
    name: str(row.name),
    subtitle: str(row.subtitle),
    kicker: str(config.kicker),
    actionLabel: str(config.actionLabel),
    actionHref: str(config.actionHref),
    cardStyle: str(config.cardStyle),
    layout: str(config.layout),
    imageUrl: str(config.imageUrl),
    featured: featuredFrom(config.featuredCourses),
    categoryIds: idList(config.categoryIds),
    extras,
  };
}

function toOptions(picks: FeaturedPick[]): AsyncMultiSelectOption[] {
  return picks.map((pick) => ({
    value: pick.batchId,
    label: pick.title,
    secondary: pick.deliveryMode === "RECORDED" ? "Course" : "Batch",
    meta: { ...pick },
  }));
}

export function SectionCopyForm({
  row,
  onDraft,
  onTouch,
  onSaved,
}: {
  row: ResourceRow;
  onDraft: (draft: CopyDraft) => void;
  onTouch: () => void;
  onSaved: () => void;
}) {
  const key = String(row.key);
  const update = useUpdateResource("home-sections");
  const [draft, setDraft] = useState(() => fromRow(row));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", "landing-picker"],
    queryFn: () => categoriesApi.getAll(),
    enabled: key === "courses" || key === "categories",
  });

  const savedAt = String(row.updatedAt ?? "");
  useEffect(() => {
    const next = fromRow(row);
    setDraft(next);
    setErrors({});
    setChecked(false);
    onDraft(next);
  }, [row.id, savedAt, onDraft, row]);

  useEffect(() => {
    if (!checked) return;
    const parsed = sectionCopySchema.safeParse(draft);
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
  }, [checked, draft]);

  function patch(partial: Partial<CopyDraft>) {
    onTouch();
    setDraft((current) => {
      const next = { ...current, ...partial };
      onDraft(next);
      return next;
    });
  }

  const loadCourses = useMemo(
    () => async (query: string) => {
      const res = await batchesApi.getAll({
        search: query || undefined,
        limit: 20,
        page: 1,
      });
      return res.data.map((batch) => ({
        value: batch.batchId,
        label: batch.title,
        secondary: batch.deliveryMode === "RECORDED" ? "Course" : "Batch",
        meta: {
          batchId: batch.batchId,
          slug: batch.slug,
          title: batch.title,
          thumbnail: batch.thumbnail,
          deliveryMode: batch.deliveryMode,
          categoryId: batch.categoryId,
        },
      }));
    },
    [],
  );

  const loadCategories = useMemo(
    () => async (query: string) => {
      const needle = query.trim().toLowerCase();
      return categories
        .filter((category) => !category.parentCategoryId)
        .filter((category) => category.name.toLowerCase().includes(needle))
        .map((category) => ({ value: category.categoryId, label: category.name }));
    },
    [categories],
  );

  const categoryValue = draft.categoryIds.map((id) => ({
    value: id,
    label: categories.find((category) => category.categoryId === id)?.name ?? id,
  }));

  function save() {
    const parsed = sectionCopySchema.safeParse(draft);
    if (!parsed.success) {
      setChecked(true);
      setErrors(fieldErrors(parsed.error));
      toast.error("Fix the highlighted fields before saving");
      return;
    }
    setChecked(false);
    setErrors({});
    const config = asConfig(row.config);
    config.kicker = draft.kicker;
    config.actionLabel = draft.actionLabel;
    config.actionHref = draft.actionHref;
    if (key === "courses") {
      config.cardStyle = draft.cardStyle || "portrait";
      config.layout = draft.layout || "showcase";
      config.featuredCourses = draft.featured;
      config.categoryIds = draft.categoryIds;
      for (const [field] of COURSE_EXTRAS) config[field] = draft.extras[field] ?? "";
      config.libraryActionHref = draft.extras.libraryActionHref ?? "";
    }
    if (key === "categories") {
      config.cardStyle = draft.cardStyle || "tile";
      config.categoryIds = draft.categoryIds;
    }
    if (key === "why") config.imageUrl = draft.imageUrl;
    if (key === "coding") {
      for (const [field] of CODING_EXTRAS) config[field] = draft.extras[field] ?? "";
      config.guestHref = draft.extras.guestHref ?? "";
    }
    update.mutate(
      { id: String(row.id), name: draft.name, subtitle: draft.subtitle, config },
      {
        onSuccess: () => {
          toast.success("Section saved");
          onSaved();
        },
        onError: (err) => toast.error(getApiError(err, "Could not save").message),
      },
    );
  }

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kicker" error={errors.kicker}>
          <Input value={draft.kicker} onChange={(e) => patch({ kicker: e.target.value })} />
        </Field>
        <Field label="Title" error={errors.name}>
          <Input value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Field label="Subtitle" className="sm:col-span-2" error={errors.subtitle}>
          <Textarea value={draft.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} />
        </Field>
        <Field label="Link label" error={errors.actionLabel}>
          <Input value={draft.actionLabel} onChange={(e) => patch({ actionLabel: e.target.value })} />
        </Field>
        <Field label="Link" error={errors.actionHref}>
          <LinkTargetField value={draft.actionHref} onChange={(actionHref) => patch({ actionHref })} />
        </Field>
      </div>

      {key === "courses" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            label="Course cards"
            value={draft.cardStyle || "portrait"}
            onChange={(cardStyle) => patch({ cardStyle })}
            options={[
              ["portrait", "Large image cards"],
              ["compact", "Compact cards"],
              ["row", "List rows"],
            ]}
          />
          <Choice
            label="Section layout"
            value={draft.layout || "showcase"}
            onChange={(layout) => patch({ layout })}
            options={[
              ["showcase", "One carousel"],
              ["split", "Live and recorded"],
            ]}
          />
          <Field label="Courses to feature" className="sm:col-span-2" error={errorFor(errors, "featured")}>
            <AsyncMultiSelect
              value={toOptions(draft.featured)}
              onChange={(next) => patch({ featured: next.map(optionToPick) })}
              loadOptions={loadCourses}
              placeholder="Published courses, or pick specific ones"
              searchPlaceholder="Search courses"
            />
          </Field>
          <Field label="Category filters" className="sm:col-span-2" error={errorFor(errors, "categoryIds")}>
            <AsyncMultiSelect
              value={categoryValue}
              onChange={(next) => patch({ categoryIds: next.map((option) => option.value) })}
              loadOptions={loadCategories}
              placeholder="All categories"
              searchPlaceholder="Search categories"
            />
          </Field>
          {draft.layout === "split"
            ? COURSE_EXTRAS.map(([field, label]) => (
                <Field key={field} label={label} error={errors[`extras.${field}`]}>
                  <Input
                    value={draft.extras[field] ?? ""}
                    onChange={(e) =>
                      patch({ extras: { ...draft.extras, [field]: e.target.value } })
                    }
                  />
                </Field>
              ))
            : null}
          {draft.layout === "split" ? (
            <Field label="Second rail link" error={errors["extras.libraryActionHref"]}>
              <LinkTargetField
                value={draft.extras.libraryActionHref ?? ""}
                onChange={(href) =>
                  patch({ extras: { ...draft.extras, libraryActionHref: href } })
                }
              />
            </Field>
          ) : null}
        </div>
      ) : null}

      {key === "categories" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            label="Category cards"
            value={draft.cardStyle || "tile"}
            onChange={(cardStyle) => patch({ cardStyle })}
            options={[
              ["tile", "Large tiles"],
              ["compact", "Compact tiles"],
            ]}
          />
          <Field label="Categories to show" className="sm:col-span-2" error={errorFor(errors, "categoryIds")}>
            <AsyncMultiSelect
              value={categoryValue}
              onChange={(next) => patch({ categoryIds: next.map((option) => option.value) })}
              loadOptions={loadCategories}
              placeholder="All parent categories"
              searchPlaceholder="Search categories"
            />
          </Field>
        </div>
      ) : null}

      {key === "why" ? (
        <Field label="Side image" error={errors.imageUrl}>
          <FileUpload
            value={draft.imageUrl || null}
            preview={draft.imageUrl || undefined}
            folder="cms"
            cropAspect={4 / 3}
            aspectClassName="aspect-[4/3]"
            onUploadComplete={(_key, url) => patch({ imageUrl: url })}
            onRemove={() => patch({ imageUrl: "" })}
          />
        </Field>
      ) : null}

      {key === "coding" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {CODING_EXTRAS.map(([field, label]) => (
            <Field
              key={field}
              label={label}
              className={field === "guestBody" ? "sm:col-span-2" : undefined}
              error={errors[`extras.${field}`]}
            >
              {field === "guestBody" ? (
                <Textarea
                  value={draft.extras[field] ?? ""}
                  onChange={(e) => patch({ extras: { ...draft.extras, [field]: e.target.value } })}
                />
              ) : (
                <Input
                  value={draft.extras[field] ?? ""}
                  onChange={(e) => patch({ extras: { ...draft.extras, [field]: e.target.value } })}
                />
              )}
            </Field>
          ))}
          <Field label="Guest link" error={errors["extras.guestHref"]}>
            <LinkTargetField
              value={draft.extras.guestHref ?? ""}
              onChange={(href) => patch({ extras: { ...draft.extras, guestHref: href } })}
            />
          </Field>
        </div>
      ) : null}

      <Button size="sm" onClick={save} disabled={update.isLoading}>
        {update.isLoading ? "Saving…" : "Save section"}
      </Button>
    </div>
  );
}

function optionToPick(option: AsyncMultiSelectOption): FeaturedPick {
  const meta = option.meta ?? {};
  return {
    batchId: option.value,
    slug: typeof meta.slug === "string" ? meta.slug : "",
    title: option.label,
    thumbnail: typeof meta.thumbnail === "string" ? meta.thumbnail : null,
    deliveryMode: typeof meta.deliveryMode === "string" ? meta.deliveryMode : "",
    categoryId: typeof meta.categoryId === "string" ? meta.categoryId : null,
  };
}

function Field({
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

function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <Field label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([id, text]) => (
            <SelectItem key={id} value={id}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
