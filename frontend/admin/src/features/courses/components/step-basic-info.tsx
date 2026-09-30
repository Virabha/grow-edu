"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import { FileUpload } from "@/components/ui/file-upload";
import { useCategories } from "@/lib/hooks/use-data";
import type { Batch } from "@/features/batches/types";
import { SecureImage } from "@/components/ui/secure-image";
import { useCourseLanguages } from "../hooks/use-course-taxonomy";
import { useCourseLevels } from "../hooks/use-course-taxonomy";
import { AutosavedField, slugify } from "./autosaved-field";
import { PromoVideoField } from "./promo-video-field";
import type { CourseStepProps } from "./step-props";

const NO_SELECTION = "__none__";

const PENDING_IMAGE = "__pending__";

export function StepBasicInfo({
  batch,
  editable,
  autosave,
  applyLocally,
  validity,
  readinessRequirements,
  thumbnailUploadRef,
}: CourseStepProps) {
  const { data: categories = [] } = useCategories();
  const { data: languages = [] } = useCourseLanguages();
  const languageNames = useMemo(() => {
    const names = languages.map((language) => language.name);
    if (batch.language && !names.includes(batch.language)) {
      return [batch.language, ...names];
    }
    return names;
  }, [batch.language, languages]);
  const { data: levels = [] } = useCourseLevels();

  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(
    batch.thumbnail?.startsWith("http") ? batch.thumbnail : null,
  );
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [slug, setSlug] = useState(batch.slug ?? "");
  const slugTouched = useRef((batch.slug ?? "").trim().length > 0);

  const [parentCatId, setParentCatId] = useState<string>(NO_SELECTION);

  const commit = useCallback(
    (patch: Record<string, unknown>) => {
      autosave.set(patch);
    },
    [autosave],
  );

  const commitAndRender = useCallback(
    (patch: Record<string, unknown>) => {
      applyLocally(patch as Partial<Batch>);
      autosave.set(patch);
    },
    [applyLocally, autosave],
  );

  useEffect(() => {
    if (categories.length === 0 || !batch.categoryId) return;
    if (parentCatId !== NO_SELECTION) return;
    const cat = categories.find((c) => c.categoryId === batch.categoryId);
    if (!cat) return;
    // Walk up to the root so 3-level seed trees still open the right parent.
    let rootId = cat.categoryId;
    let cursor: typeof cat | undefined = cat;
    while (cursor?.parentCategoryId) {
      rootId = cursor.parentCategoryId;
      cursor = categories.find((c) => c.categoryId === cursor?.parentCategoryId);
    }
    setParentCatId(rootId);
  }, [categories, batch.categoryId, parentCatId]);

  const topLevelCategories = useMemo(
    () => categories.filter((c) => !c.parentCategoryId),
    [categories],
  );

  const childCategories = useMemo(() => {
    if (parentCatId === NO_SELECTION) return [];
    const underRoot = categories.filter((c) => {
      let cursor = c;
      while (cursor.parentCategoryId) {
        if (cursor.parentCategoryId === parentCatId) return true;
        const parent = categories.find(
          (p) => p.categoryId === cursor.parentCategoryId,
        );
        if (!parent) return false;
        cursor = parent;
      }
      return false;
    });
    // Prefer selectable leaves; fall back to direct children if the tree is flat.
    const leaves = underRoot.filter(
      (c) => !categories.some((other) => other.parentCategoryId === c.categoryId),
    );
    return leaves.length > 0 ? leaves : underRoot;
  }, [categories, parentCatId]);

  const selectedChildId = useMemo(() => {
    if (parentCatId === NO_SELECTION || childCategories.length === 0)
      return NO_SELECTION;
    if (
      batch.categoryId &&
      childCategories.some((c) => c.categoryId === batch.categoryId)
    ) {
      return batch.categoryId;
    }
    return NO_SELECTION;
  }, [childCategories, batch.categoryId, parentCatId]);

  const onParentCatChange = useCallback(
    (value: string) => {
      setParentCatId(value);
      if (value === NO_SELECTION) {
        commitAndRender({ categoryId: "" });
        return;
      }
      commitAndRender({ categoryId: value });
    },
    [categories, commitAndRender],
  );

  const commitSchedule = useCallback(
    (patch: { startDate?: string | null; endDate?: string | null }) => {
      applyLocally(patch as Partial<Batch>);
      const start =
        patch.startDate !== undefined ? patch.startDate : batch.startDate;
      const end = patch.endDate !== undefined ? patch.endDate : batch.endDate;
      if (start && end && new Date(end).getTime() <= new Date(start).getTime()) {
        return;
      }
      autosave.set(patch);
    },
    [applyLocally, autosave, batch.startDate, batch.endDate],
  );

  const scheduleOrderError =
    batch.startDate &&
    batch.endDate &&
    new Date(batch.endDate).getTime() <= new Date(batch.startDate).getTime()
      ? "The end date must be after the start date."
      : null;

  const onTitleChange = useCallback(
    (patch: Record<string, unknown>) => {
      const title = String(patch.title ?? "");
      if (slugTouched.current) {
        commit({ title });
        return;
      }
      const derived = slugify(title);
      setSlug(derived);
      commit({ title, slug: derived });
    },
    [commit],
  );

  const scheduleError =
    readinessRequirements.find((r) => r.field === "schedule")?.message ?? null;

  return (
    <div className="min-w-0 space-y-6">
      <section className="space-y-3">
        <header className="space-y-0.5">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Basics
          </h2>
          <p className="text-xs text-muted-foreground">
            Title, URL, and search appearance.
          </p>
        </header>

        <AutosavedField
          name="title"
          label="Course title"
          required
          initialValue={batch.title}
          hint="Shown on cards and the course page."
          onCommit={onTitleChange}
          onValidity={validity.report}
          externalError={validity.errors.title}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              className="h-9"
              placeholder="e.g. Complete React Developer Bootcamp"
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="slug"
          label="URL slug"
          required
          initialValue={slug}
          hint="Follows the title until you edit it."
          onCommit={commit}
          onValidity={validity.report}
          externalError={validity.errors.slug}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              className="h-9"
              onChange={(e) => {
                slugTouched.current = true;
                setSlug(e.target.value);
                onChange(e.target.value);
              }}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="shortDescription"
          label="Subtitle"
          initialValue={batch.shortDescription ?? ""}
          hint="One line on the course card."
          onCommit={commit}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Textarea
              id={id}
              rows={2}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              placeholder="Build and ship three production React apps."
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>
      </section>

      <section className="space-y-3">
        <header className="space-y-0.5">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Classification
          </h2>
          <p className="text-xs text-muted-foreground">
            Helps learners find the right fit.
          </p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Category</Label>
          <Select
            disabled={!editable}
            value={parentCatId}
            onValueChange={onParentCatChange}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SELECTION}>No category</SelectItem>
              {topLevelCategories.map((cat) => (
                <SelectItem key={cat.categoryId} value={cat.categoryId}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {childCategories.length > 0 && (
            <Select
              disabled={!editable}
              value={selectedChildId}
              onValueChange={(value) =>
                commitAndRender({
                  categoryId: value === NO_SELECTION ? "" : value,
                })
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Choose a subcategory" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SELECTION}>No subcategory</SelectItem>
                {childCategories.map((cat) => (
                  <SelectItem key={cat.categoryId} value={cat.categoryId}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Level</Label>
          <Select
            disabled={!editable}
            value={batch.levelId ?? NO_SELECTION}
            onValueChange={(value) =>
              commitAndRender({ levelId: value === NO_SELECTION ? "" : value })
            }
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Who is this for?" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SELECTION}>Not specified</SelectItem>
              {levels.map((level) => (
                <SelectItem key={level.id} value={level.id}>
                  {level.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">
            Language<span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Select
            disabled={!editable}
            value={batch.language ?? ""}
            onValueChange={(value) => {
              validity.report("language", null);
              commitAndRender({ language: value });
            }}
          >
            <SelectTrigger
              className="h-9"
              aria-invalid={Boolean(validity.errors.language)}
            >
              <SelectValue placeholder="Choose a language" />
            </SelectTrigger>
            <SelectContent>
              {languageNames.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {validity.errors.language ? (
            <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
              <AlertCircle className="size-3 shrink-0" />
              {validity.errors.language}
            </p>
          ) : languageNames.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Add languages under Courses → Languages.
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Delivery</Label>
          <Select
            disabled={!editable}
            value={batch.deliveryMode}
            onValueChange={(value) => commitAndRender({ deliveryMode: value })}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Recorded, self-paced" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
              <SelectItem value="LIVE">Live cohort</SelectItem>
              <SelectItem value="HYBRID">Hybrid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        </div>
      </section>

      {batch.deliveryMode !== "RECORDED" && (
        <section className="space-y-3">
          <header className="space-y-0.5">
            <h2 className="text-sm font-medium tracking-tight text-foreground">
              Schedule
            </h2>
            <p className="text-xs text-muted-foreground">
              When this cohort runs.
            </p>
          </header>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Start date<span className="ml-0.5 text-destructive">*</span>
              </Label>
              <DatePicker
                className="h-9"
                disabled={!editable}
                placeholder="Pick a start date"
                value={batch.startDate ? new Date(batch.startDate) : undefined}
                onChange={(date) =>
                  commitSchedule({
                    startDate: date ? date.toISOString() : null,
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                End date<span className="ml-0.5 text-destructive">*</span>
              </Label>
              <DatePicker
                className="h-9"
                disabled={!editable}
                placeholder="Pick an end date"
                value={batch.endDate ? new Date(batch.endDate) : undefined}
                onChange={(date) =>
                  commitSchedule({ endDate: date ? date.toISOString() : null })
                }
              />
              {scheduleOrderError !== null && (
                <p
                  role="alert"
                  className="flex items-center gap-1 text-xs text-destructive"
                >
                  <AlertCircle className="size-3 shrink-0" />
                  {scheduleOrderError}
                </p>
              )}
            </div>
          </div>
          {scheduleError !== null && (
            <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
              <AlertCircle className="size-3 shrink-0" />
              {scheduleError}
            </p>
          )}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">
            Thumbnail<span className="ml-0.5 text-destructive">*</span>
          </Label>
          {editable ? (
            <FileUpload
              ref={thumbnailUploadRef}
              className="w-full sm:max-w-none"
              preview={thumbnailPreview}
              value={
                batch.thumbnail && batch.thumbnail !== PENDING_IMAGE
                  ? batch.thumbnail
                  : null
              }
              deferUpload
              cropAspect={16 / 9}
              accept="image/jpeg,image/png,image/webp"
              aspectClassName="aspect-video"
              folder="courses"
              label="Upload thumbnail"
              onPendingFile={(file) => {
                if (!file) return;
                applyLocally({ thumbnail: PENDING_IMAGE });
                validity.report("thumbnail", null);
                setThumbnailUploading(true);
                void thumbnailUploadRef?.current
                  ?.flushUpload()
                  .catch(() => {
                    applyLocally({ thumbnail: "" });
                    validity.report(
                      "thumbnail",
                      "That image could not be uploaded. Check your connection and pick it again.",
                    );
                  })
                  .finally(() => setThumbnailUploading(false));
              }}
              onUploadComplete={(key, url) => {
                setThumbnailPreview(url);
                commitAndRender({ thumbnail: key });
                validity.report("thumbnail", null);
                setThumbnailUploading(false);
              }}
              onRemove={() => {
                setThumbnailPreview(null);
                setThumbnailUploading(false);
                commitAndRender({ thumbnail: "" });
                validity.report("thumbnail", "Thumbnail is required");
              }}
            />
          ) : (batch.thumbnail || thumbnailPreview) ? (
            <div className="aspect-video w-full overflow-hidden rounded-md border border-border">
              <SecureImage
                src={thumbnailPreview ?? batch.thumbnail ?? ""}
                alt="Course thumbnail"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-muted px-4 text-center">
              <p className="text-xs font-medium text-foreground">
                No thumbnail yet
              </p>
              <p className="text-xs text-muted-foreground">
                An admin or the course author needs to upload one before this
                course can go for review.
              </p>
            </div>
          )}
          {validity.errors.thumbnail ? (
            <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
              <AlertCircle className="size-3 shrink-0" />
              {validity.errors.thumbnail}
            </p>
          ) : thumbnailUploading ? (
            <p aria-live="polite" className="text-xs text-muted-foreground">
              Uploading the thumbnail — it is not saved yet.
            </p>
          ) : editable ? (
            <p className="text-xs text-muted-foreground">
              1280×720 · JPG, PNG or WebP. Other file types are not accepted.
            </p>
          ) : null}
        </div>

        <PromoVideoField
          batch={batch}
          editable={editable}
          onCommit={commitAndRender}
        />
      </section>
    </div>
  );
}
