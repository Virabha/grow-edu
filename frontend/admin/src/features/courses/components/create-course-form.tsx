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

export function CreateCourseForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [deliveryMode, setDeliveryMode] =
    useState<BatchDeliveryMode>("RECORDED");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setError("Give the course a working title. You can change it later.");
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
      router.replace(`/admin/courses/${batch.batchId}/edit`);
    } catch (caught) {
      const api = getApiError(caught, "Could not create the course");
      setError(api.message);
      toast.error(api.message);
      setWorking(false);
    }
  }

  return (
    <div className="space-y-5 p-5 sm:p-6">
      <div className="space-y-1.5">
        <Label htmlFor="course-title" className="text-xs font-medium">
          Working title<span className="ml-0.5 text-destructive">*</span>
        </Label>
        <Input
          id="course-title"
          value={title}
          autoFocus
          aria-invalid={error !== null}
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
            Everything else is filled in afterwards, and saves as you type.
          </p>
        )}
      </div>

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
          <SelectTrigger id="course-delivery">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="RECORDED">Recorded, self-paced</SelectItem>
            <SelectItem value="LIVE">Live cohort</SelectItem>
            <SelectItem value="HYBRID">Hybrid</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Recorded courses do not need a start or end date.
        </p>
      </div>

      <Button onClick={create} disabled={working} className="w-full sm:w-auto">
        {working && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
        Create and start authoring
      </Button>
    </div>
  );
}
