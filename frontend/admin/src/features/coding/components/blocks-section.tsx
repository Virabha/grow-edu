"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { BlockEditor } from "./block-editor";
import { useUpdateProblem } from "../hooks/use-coding";
import type { ContentBlock, ProblemDetail, UpdateProblemDto } from "../types";

interface BlocksSectionProps {
  problem: ProblemDetail;
  field: "statement" | "constraints";
  label: string;
  requireNonEmpty?: boolean;
}

export function BlocksSection({
  problem,
  field,
  label,
  requireNonEmpty = false,
}: BlocksSectionProps) {
  const update = useUpdateProblem(problem.problemId);
  const [blocks, setBlocks] = useState<ContentBlock[]>(problem[field]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBlocks(problem[field]);
  }, [problem, field]);

  async function handleSave() {
    const nonEmpty = blocks.filter((b) =>
      b.type === "TEXT"
        ? b.text.trim() !== ""
        : b.type === "CODE"
          ? b.code.trim() !== ""
          : true,
    );

    if (requireNonEmpty && nonEmpty.length === 0) {
      setError(`${label} must have at least one block with content.`);
      return;
    }
    setError(null);

    const payload: UpdateProblemDto = { [field]: nonEmpty };

    try {
      await update.mutateAsync(payload);
    } catch (err) {
      toast.error(getApiError(err, `Failed to save ${label.toLowerCase()}`).message);
    }
  }

  return (
    <div className="space-y-4">
      <BlockEditor
        value={blocks}
        onChange={(b) => {
          setBlocks(b);
          setError(null);
        }}
        disabled={update.isLoading}
      />
      {error !== null && (
        <p className="text-xs text-destructive">{error}</p>
      )}
      <div className="flex justify-end border-t border-border pt-4">
        <Button className="h-9" onClick={handleSave} disabled={update.isLoading}>
          {update.isLoading ? "Saving…" : `Save ${label.toLowerCase()}`}
        </Button>
      </div>
    </div>
  );
}
