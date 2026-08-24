"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Radio, Video } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getApiError } from "@/lib/api/errors";
import { useUpdateBatch } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";

export function LiveDeliveryCard({ batch }: { batch: Batch }) {
  const updateBatch = useUpdateBatch();
  const [familyId, setFamilyId] = useState(batch.courseFamilyId ?? "");

  async function save(dto: {
    selfHostedMeetings?: boolean;
    courseFamilyId?: string | null;
  }) {
    try {
      await updateBatch.mutateAsync({ batchId: batch.batchId, dto });
      toast.success("Live delivery settings saved");
    } catch (err) {
      toast.error(getApiError(err, "Could not save live delivery settings").message);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Radio className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold">Live delivery</h3>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Groedu-hosted classes with recording</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Runs this batch&apos;s live classes on your own Jitsi server and records
            every class automatically into the course archive. Leave off to keep
            using the existing meeting provider.
          </p>
        </div>
        <Switch
          checked={batch.selfHostedMeetings}
          disabled={updateBatch.isPending}
          onCheckedChange={(checked) => void save({ selfHostedMeetings: checked })}
        />
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center gap-2">
          <Video className="size-3.5 text-muted-foreground" />
          <p className="text-sm font-medium">Course family</p>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Batches sharing this id are cohorts of the same course. Learners in any of
          them can watch the others&apos; recordings. Cloning a batch fills this in
          automatically.
        </p>
        <div className="mt-3 flex gap-2">
          <Input
            value={familyId}
            onChange={(event) => setFamilyId(event.target.value)}
            placeholder="Leave empty to keep this batch's recordings private to it"
            className="h-9"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={
              updateBatch.isPending ||
              familyId.trim() === (batch.courseFamilyId ?? "")
            }
            onClick={() =>
              void save({ courseFamilyId: familyId.trim() || null })
            }
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
