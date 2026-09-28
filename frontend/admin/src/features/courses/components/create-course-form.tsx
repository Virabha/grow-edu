"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { batchesApi } from "@/features/batches/api/batches.api";
import type { BatchDeliveryMode } from "@/features/batches/types";
import { getApiError } from "@/lib/api/errors";
import { slugify } from "./autosaved-field";

interface CreateCourseFormProps {
  editorBaseHref?: string;
  recordedOnly?: boolean;
  initialDelivery?: BatchDeliveryMode;
}

export function CreateCourseForm({
  editorBaseHref = "/admin/courses",
  recordedOnly = false,
  initialDelivery = "RECORDED",
}: CreateCourseFormProps = {}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [deliveryMode, setDeliveryMode] =
    useState<BatchDeliveryMode>(initialDelivery);
  const liveBatch = !recordedOnly && deliveryMode !== "RECORDED";
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setError("Title is required");
      return;
    }

    setWorking(true);
    setError(null);
    try {
      const batch = await batchesApi.create({
        title: trimmed,
        slug: slugify(trimmed),
        price: 0,
        deliveryMode,
      });
      router.replace(`${editorBaseHref}/${batch.batchId}/edit`);
    } catch (caught) {
      const api = getApiError(caught, "Could not create the course");
      setError(api.message);
      toast.error(api.message);
      setWorking(false);
    }
  }

  return (
    <div className="space-y-5 p-4 sm:p-5 md:p-6">
      <header className="space-y-1">
        <h2 className="font-display text-lg font-medium tracking-tight text-foreground">
          {liveBatch ? "Start a live batch" : "Start with a title"}
        </h2>
        <p className="text-pretty text-xs text-muted-foreground sm:text-sm">
          {liveBatch
            ? "Set the cohort dates and classes after this. The title can change later."
            : "Everything else autosaves in the editor."}
        </p>
      </header>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="course-title" className="text-xs font-medium">
            Title<span className="ml-0.5 text-destructive">*</span>
          </Label>
          <Input
            id="course-title"
            value={title}
            autoFocus
            aria-invalid={error !== null}
            className="h-9"
            placeholder="e.g. Complete React Developer Bootcamp"
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") void create();
            }}
          />
          {error ? (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              You can change this later.
            </p>
          )}
        </div>

        {recordedOnly ? (
          <div className="rounded-lg border border-border bg-muted/35 px-3 py-2.5">
            <p className="text-xs font-medium text-foreground">
              Recorded, self-paced
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Add videos, text, quizzes, coding questions, and assignments in
              the course editor.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="course-delivery" className="text-xs font-medium">
              Delivery
            </Label>
            <Select
              value={deliveryMode}
              onValueChange={(value) =>
                setDeliveryMode(value as BatchDeliveryMode)
              }
            >
              <SelectTrigger id="course-delivery" className="h-9 w-full">
                <SelectValue placeholder="Recorded, self-paced" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
                <SelectItem value="LIVE">Live cohort</SelectItem>
                <SelectItem value="HYBRID">Hybrid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Button
        onClick={create}
        disabled={working}
        className="h-9 w-full"
      >
        {working && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
        {liveBatch ? "Create batch" : "Create course"}
      </Button>
    </div>
  );
}
