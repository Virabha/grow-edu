"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { uploadFile } from "@/lib/api/upload";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import {
  EMPTY_RICH_DOCUMENT,
  isEmptyRichDocument,
  type RichNode,
} from "@/lib/rich-document";
import { useUpdateProblem } from "../hooks/use-coding";
import type { ProblemDetail, UpdateProblemDto } from "../types";

interface BlocksSectionProps {
  problem: ProblemDetail;
  field: "statement" | "constraints";
  label: string;
  placeholder: string;
  requireNonEmpty?: boolean;
  readOnly?: boolean;
}

function initialValue(problem: ProblemDetail, field: BlocksSectionProps["field"]): RichNode[] {
  const rich = field === "statement" ? problem.statementRich : problem.constraintsRich;
  return rich && rich.length > 0 ? rich : EMPTY_RICH_DOCUMENT;
}

export function BlocksSection({
  problem,
  field,
  label,
  placeholder,
  requireNonEmpty = false,
  readOnly = false,
}: BlocksSectionProps) {
  const update = useUpdateProblem(problem.problemId);
  const [value, setValue] = useState<RichNode[]>(() => initialValue(problem, field));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setValue(initialValue(problem, field));
  }, [problem, field]);

  async function handleSave() {
    if (requireNonEmpty && isEmptyRichDocument(value)) {
      setError(`${label} cannot be empty.`);
      return;
    }
    setError(null);

    const payload: UpdateProblemDto = { [field]: value };

    try {
      await update.mutateAsync(payload);
      toast.success(`${label} saved`);
    } catch (err) {
      toast.error(getApiError(err, `Failed to save ${label.toLowerCase()}`).message);
    }
  }

  return (
    <div className="space-y-4">
      <RichEditor
        value={value}
        placeholder={placeholder}
        disabled={update.isLoading}
        uploadImage={(file) => uploadFile(file, "misc")}
        onChange={(next) => {
          setValue(next);
          setError(null);
        }}
      />
      {error !== null && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end border-t border-border pt-4">
        <Button className="h-9" onClick={handleSave} disabled={update.isLoading || readOnly}>
          {update.isLoading ? "Saving…" : `Save ${label.toLowerCase()}`}
        </Button>
      </div>
    </div>
  );
}
