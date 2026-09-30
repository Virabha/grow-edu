"use client";

import * as React from "react";
import { toast } from "@/lib/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ResourceField,
  type FieldSpec,
  type FieldValue,
} from "@/components/admin/resource-field";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";

interface SettingsResponse {
  group: string;
  meta: { title: string; description: string };
  fields: FieldSpec[];
  values: Record<string, FieldValue>;
}

function rangeMessage(min?: number, max?: number): string {
  if (min !== undefined && max !== undefined) {
    return `Enter a value between ${min} and ${max}.`;
  }
  if (min !== undefined) return `Enter ${min} or more.`;
  return `Enter ${max} or less.`;
}

function validateSettings(
  fields: FieldSpec[],
  values: Record<string, FieldValue>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type !== "number") continue;
    const raw = values[field.key];
    if (raw === "" || raw === null || raw === undefined) {
      if (field.required) errors[field.key] = "Enter a value.";
      continue;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      errors[field.key] = "Enter a number.";
      continue;
    }
    if (field.integer && !Number.isInteger(parsed)) {
      errors[field.key] = "Enter a whole number.";
      continue;
    }
    if (field.min !== undefined && parsed < field.min) {
      errors[field.key] = rangeMessage(field.min, field.max);
      continue;
    }
    if (field.max !== undefined && parsed > field.max) {
      errors[field.key] = rangeMessage(field.min, field.max);
    }
  }
  return errors;
}

/**
 * Renders any settings group from its server-supplied field list.
 *
 * The documentation describes ~20 settings pages that are all the same shape —
 * load a group of keys, edit, save — so they share this one screen rather than
 * twenty near-identical copies.
 */
export function SettingsPage({
  group,
  children,
  embedded = false,
}: {
  group: string;
  children?: (values: Record<string, FieldValue>) => React.ReactNode;
  embedded?: boolean;
}) {
  const queryClient = useQueryClient();
  const [values, setValues] = React.useState<Record<string, FieldValue> | null>(
    null,
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["settings", group],
    queryFn: () =>
      apiClient.get<SettingsResponse>(`/settings/${group}`).then((r) => r.data),
  });

  const save = useMutation({
    mutationFn: (body: Record<string, FieldValue>) =>
      apiClient.put(`/settings/${group}`, body).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", group] });
      toast.success("Settings saved");
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not save these settings").message),
  });

  // Server values are the source of truth until the user edits something.
  const current = values ?? data?.values ?? {};
  const dirty = values !== null;
  const errors = validateSettings(data?.fields ?? [], current);
  const hasErrors = Object.keys(errors).length > 0;

  const fields = (
    <div className={embedded ? "space-y-4" : "grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,640px)_1fr]"}>
      <Card>
        <CardContent className="space-y-4 py-4">
          {isLoading || !data ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-md" />
            ))
          ) : (
            data.fields.map((field) => (
              <ResourceField
                key={field.key}
                field={field}
                value={current[field.key]}
                error={errors[field.key]}
                onChange={(value) =>
                  setValues({ ...current, [field.key]: value })
                }
              />
            ))
          )}
          {embedded && data && (
            <div className="flex items-center gap-2 border-t border-border pt-4">
              <Button
                size="sm"
                disabled={!dirty || hasErrors || save.isLoading}
                onClick={() => save.mutate(current)}
              >
                {save.isLoading ? "Saving…" : "Save changes"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!dirty || save.isLoading}
                onClick={() => setValues(null)}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Discard
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {children?.(current)}
    </div>
  );

  if (isError) {
    const empty = (
      <EmptyState
        title="We could not load these settings"
        description={getApiError(error, "Please try again.").message}
        action={{ label: "Try again", onClick: () => void refetch() }}
      />
    );
    if (embedded) return empty;
    return <PageLayout header="Settings">{empty}</PageLayout>;
  }

  if (embedded) return fields;

  return (
    <PageLayout
      header={data?.meta.title ?? "Settings"}
      description={data?.meta.description}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={!dirty || save.isLoading}
            onClick={() => setValues(null)}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Discard
          </Button>
          <Button
            size="sm"
            disabled={!dirty || hasErrors || save.isLoading}
            onClick={() => save.mutate(current)}
          >
            {save.isLoading ? "Saving…" : "Save changes"}
          </Button>
        </div>
      }
    >
      {fields}
    </PageLayout>
  );
}
