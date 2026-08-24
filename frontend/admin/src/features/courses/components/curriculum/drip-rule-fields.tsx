"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import { useUnlockRule } from "../../hooks/use-courses";

type Mode = "IMMEDIATE" | "ON_DATE" | "AFTER_DAYS";

interface DripRuleFieldsProps {
  batchId: string;
  lessonId: string;
  editable: boolean;
}

export function DripRuleFields({
  batchId,
  lessonId,
  editable,
}: DripRuleFieldsProps) {
  const [mode, setMode] = useState<Mode>("IMMEDIATE");
  const [unlockAt, setUnlockAt] = useState<Date | undefined>();
  const [afterDays, setAfterDays] = useState("");

  const { data: rule, isLoading: ruleLoading } = useUnlockRule(batchId, lessonId);

  useEffect(() => {
    if (ruleLoading || rule === undefined) {
      setMode("IMMEDIATE");
      setUnlockAt(undefined);
      setAfterDays("");
      return;
    }
    if (rule.unlockAt !== null) {
      setMode("ON_DATE");
      setUnlockAt(new Date(rule.unlockAt));
      setAfterDays("");
    } else if (rule.unlockAfterDays !== null) {
      setMode("AFTER_DAYS");
      setUnlockAt(undefined);
      setAfterDays(String(rule.unlockAfterDays));
    } else {
      setMode("IMMEDIATE");
      setUnlockAt(undefined);
      setAfterDays("");
    }
  }, [rule, ruleLoading]);

  const save = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        await apiClient.put(
          `/batches/${batchId}/lessons/${lessonId}/unlock-rule`,
          body,
        );
      } catch (error) {
        toast.error(
          getApiError(error, "Could not save the unlock rule").message,
        );
      }
    },
    [batchId, lessonId],
  );

  function pick(next: Mode) {
    setMode(next);
    if (next === "IMMEDIATE") {
      void save({ unlockAt: null, unlockAfterDays: null });
    }
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">Availability</Label>
      <p className="text-xs text-muted-foreground">
        When learners can open this item.
      </p>

      <RadioGroup
        value={mode}
        disabled={!editable || ruleLoading}
        onValueChange={(value) => pick(value as Mode)}
        className="space-y-1.5"
      >
        <div className="flex items-center gap-2">
          <RadioGroupItem value="IMMEDIATE" id={`drip-now-${lessonId}`} />
          <Label
            htmlFor={`drip-now-${lessonId}`}
            className="text-xs font-normal"
          >
            Available immediately
          </Label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RadioGroupItem value="ON_DATE" id={`drip-date-${lessonId}`} />
          <Label
            htmlFor={`drip-date-${lessonId}`}
            className="text-xs font-normal"
          >
            Unlock on
          </Label>
          <DateTimePicker
            value={unlockAt}
            disabled={!editable || mode !== "ON_DATE"}
            placeholder="Unlock date"
            className="h-9 w-[220px]"
            onChange={(date) => {
              setUnlockAt(date);
              if (mode === "ON_DATE" && date) {
                void save({
                  unlockAt: date.toISOString(),
                  unlockAfterDays: null,
                });
              }
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RadioGroupItem value="AFTER_DAYS" id={`drip-days-${lessonId}`} />
          <Label
            htmlFor={`drip-days-${lessonId}`}
            className="text-xs font-normal"
          >
            Unlock
          </Label>
          <Input
            type="number"
            min={0}
            value={afterDays}
            disabled={!editable || mode !== "AFTER_DAYS"}
            className="h-9 w-20"
            onChange={(e) => setAfterDays(e.target.value)}
            onBlur={() => {
              if (mode === "AFTER_DAYS" && afterDays !== "") {
                void save({
                  unlockAfterDays: Number(afterDays),
                  unlockAt: null,
                });
              }
            }}
          />
          <span className="text-xs text-muted-foreground">
            days after each learner enrols
          </span>
        </div>
      </RadioGroup>
    </div>
  );
}
