"use client";

import { useCallback, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThumbnailUpload } from "@/components/ui/thumbnail-upload";
import { useCategories } from "@/lib/hooks/use-data";
import type { Batch } from "@/features/batches/types";
import { COURSE_LEVELS } from "../types";
import { AutosavedField, slugify } from "./autosaved-field";
import { PromoVideoField } from "./promo-video-field";
import type { CourseStepProps } from "./step-props";

const NO_SELECTION = "__none__";

const LANGUAGES = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Marathi",
];

export function StepBasicInfo({
  batch,
  editable,
  autosave,
  applyLocally,
}: CourseStepProps) {
  const { data: categories = [] } = useCategories();
  const [slugTouched, setSlugTouched] = useState(
    (batch.slug ?? "").trim().length > 0,
  );
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  const commit = useCallback(
    (patch: Record<string, unknown>) => {
      applyLocally(patch as Partial<Batch>);
      autosave.set(patch);
    },
    [applyLocally, autosave],
  );

  const onTitleChange = useCallback(
    (value: unknown) => {
      const title = typeof value === "string" ? value : "";
      if (slugTouched) {
        commit({ title });
        return;
      }
      commit({ title, slug: slugify(title) });
    },
    [commit, slugTouched],
  );

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <header>
          <h2 className="text-sm font-semibold">What is this course?</h2>
          <p className="text-xs text-muted-foreground">
            How learners find it and decide whether it is pitched at them.
          </p>
        </header>

        <AutosavedField
          name="title"
          label="Course title"
          required
          hint="The headline learners see in the catalogue."
          onCommit={() => undefined}
        >
          {({ id, invalid }) => (
            <Input
              id={id}
              defaultValue={batch.title}
              disabled={!editable}
              aria-invalid={invalid}
              placeholder="e.g. Complete React Developer Bootcamp"
              onChange={(e) => onTitleChange(e.target.value)}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="slug"
          label="URL slug"
          hint="Generated from the title. Edit it and it stops following."
          onCommit={commit}
        >
          {({ id, invalid, onValueChange }) => (
            <Input
              id={id}
              key={slugTouched ? "manual" : batch.slug}
              defaultValue={batch.slug}
              disabled={!editable}
              aria-invalid={invalid}
              onChange={(e) => {
                setSlugTouched(true);
                onValueChange(e.target.value);
              }}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="shortDescription"
          label="Subtitle"
          hint="One line that says more than the title. Shown on the course card."
          onCommit={commit}
        >
          {({ id, invalid, onValueChange }) => (
            <Textarea
              id={id}
              rows={2}
              defaultValue={batch.shortDescription ?? ""}
              disabled={!editable}
              aria-invalid={invalid}
              placeholder="Build and ship three production React apps from scratch."
              onChange={(e) => onValueChange(e.target.value)}
            />
          )}
        </AutosavedField>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <AutosavedField name="categoryId" label="Category" onCommit={commit}>
          {({ id, onValueChange }) => (
            <Select
              disabled={!editable}
              defaultValue={batch.categoryId ?? NO_SELECTION}
              onValueChange={(value) =>
                onValueChange(value === NO_SELECTION ? "" : value)
              }
            >
              <SelectTrigger id={id}>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SELECTION}>No category</SelectItem>
                {categories.map((category) => (
                  <SelectItem
                    key={category.categoryId}
                    value={category.categoryId}
                  >
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </AutosavedField>

        <AutosavedField name="level" label="Level" onCommit={commit}>
          {({ id, onValueChange }) => (
            <Select
              disabled={!editable}
              defaultValue={batch.level ?? NO_SELECTION}
              onValueChange={(value) =>
                onValueChange(value === NO_SELECTION ? undefined : value)
              }
            >
              <SelectTrigger id={id}>
                <SelectValue placeholder="Who is this pitched at?" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SELECTION}>Not specified</SelectItem>
                {COURSE_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </AutosavedField>

        <AutosavedField
          name="language"
          label="Language of instruction"
          required
          onCommit={commit}
        >
          {({ id, onValueChange }) => (
            <Select
              disabled={!editable}
              defaultValue={batch.language ?? "English"}
              onValueChange={onValueChange}
            >
              <SelectTrigger id={id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((language) => (
                  <SelectItem key={language} value={language}>
                    {language}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </AutosavedField>

        <AutosavedField
          name="deliveryMode"
          label="Delivery"
          hint="Recorded courses do not need a schedule."
          onCommit={commit}
        >
          {({ id, onValueChange }) => (
            <Select
              disabled={!editable}
              defaultValue={batch.deliveryMode}
              onValueChange={onValueChange}
            >
              <SelectTrigger id={id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
                <SelectItem value="LIVE">Live cohort</SelectItem>
                <SelectItem value="HYBRID">Hybrid</SelectItem>
              </SelectContent>
            </Select>
          )}
        </AutosavedField>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <AutosavedField
          name="thumbnail"
          label="Thumbnail"
          hint="16:9 works best. This is the catalogue card image."
          onCommit={commit}
        >
          {() => (
            <ThumbnailUpload
              preview={thumbnailPreview}
              storageKey={batch.thumbnail ?? undefined}
              onUploadComplete={(key, url) => {
                setThumbnailPreview(url);
                commit({ thumbnail: key });
              }}
              onRemove={() => {
                setThumbnailPreview(null);
                commit({ thumbnail: "" });
              }}
            />
          )}
        </AutosavedField>

        <PromoVideoField
          batch={batch}
          editable={editable}
          onCommit={commit}
        />
      </section>
    </div>
  );
}
