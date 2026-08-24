"use client";

import { useCallback, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { useCourseLanguages } from "../hooks/use-course-taxonomy";
import { useCourseLevels } from "../hooks/use-course-taxonomy";
import { AutosavedField, slugify } from "./autosaved-field";
import { PromoVideoField } from "./promo-video-field";
import type { CourseStepProps } from "./step-props";

const NO_SELECTION = "__none__";

export function StepBasicInfo({
  batch,
  editable,
  autosave,
  applyLocally,
  validity,
}: CourseStepProps) {
  const { data: categories = [] } = useCategories();
  const { data: languages = [] } = useCourseLanguages();
  const { data: levels = [] } = useCourseLevels();

  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [slug, setSlug] = useState(batch.slug ?? "");
  const slugTouched = useRef((batch.slug ?? "").trim().length > 0);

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
          initialValue={batch.title}
          hint="The headline learners see in the catalogue."
          onCommit={onTitleChange}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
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
          hint="Generated from the title. Edit it and it stops following."
          onCommit={commit}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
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
          hint="One line that says more than the title. Shown on the course card."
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
              placeholder="Build and ship three production React apps from scratch."
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Category</Label>
          <Select
            disabled={!editable}
            value={batch.categoryId ?? NO_SELECTION}
            onValueChange={(value) =>
              commitAndRender({
                categoryId: value === NO_SELECTION ? "" : value,
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SELECTION}>No category</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.categoryId} value={category.categoryId}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
            <SelectTrigger>
              <SelectValue placeholder="Who is this pitched at?" />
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
          {levels.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No levels yet — an administrator adds them under Courses → Levels.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">
            Language of instruction<span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Select
            disabled={!editable}
            value={batch.language ?? ""}
            onValueChange={(value) => commitAndRender({ language: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose a language" />
            </SelectTrigger>
            <SelectContent>
              {languages.map((language) => (
                <SelectItem key={language.id} value={language.name}>
                  {language.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {languages.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No languages yet — an administrator adds them under Courses →
              Languages.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Delivery</Label>
          <Select
            disabled={!editable}
            value={batch.deliveryMode}
            onValueChange={(value) => commitAndRender({ deliveryMode: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
              <SelectItem value="LIVE">Live cohort</SelectItem>
              <SelectItem value="HYBRID">Hybrid</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Recorded courses do not need a schedule.
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">
            Thumbnail<span className="ml-0.5 text-destructive">*</span>
          </Label>
          <ThumbnailUpload
            preview={thumbnailPreview}
            storageKey={batch.thumbnail ?? undefined}
            onUploadComplete={(key, url) => {
              setThumbnailPreview(url);
              commitAndRender({ thumbnail: key });
            }}
            onRemove={() => {
              setThumbnailPreview(null);
              commitAndRender({ thumbnail: "" });
            }}
          />
          <p className="text-xs text-muted-foreground">
            16:9 works best. This is the catalogue card image.
          </p>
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
