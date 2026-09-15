"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BlockField,
  type BlockFieldSpec,
  type BlockValue,
} from "@/components/admin/block-field";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";

interface BlockResponse {
  key: string;
  meta: { title: string; description: string };
  fields: BlockFieldSpec[];
  values: Record<string, BlockValue>;
}

export function ContentBlockForm({ blockKey }: { blockKey: string }) {
  const queryClient = useQueryClient();
  const [values, setValues] = React.useState<Record<string, BlockValue> | null>(
    null,
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["content-blocks", blockKey],
    queryFn: () =>
      apiClient
        .get<BlockResponse>(`/content-blocks/${blockKey}`)
        .then((r) => r.data),
  });

  const save = useMutation({
    mutationFn: (body: Record<string, BlockValue>) =>
      apiClient.put(`/content-blocks/${blockKey}`, body).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["content-blocks", blockKey] });
      toast.success("Saved — the public site will refresh shortly");
    },
    onError: (err: unknown) =>
      toast.error(getApiError(err, "Could not save").message),
  });

  const current = values ?? data?.values ?? {};
  const dirty = values !== null;

  if (isError) {
    return (
      <EmptyState
        title="Could not load this block"
        description={getApiError(error, "Something went wrong").message}
        action={{ label: "Retry", onClick: () => void refetch() }}
      />
    );
  }

  return (
    <Card className="rounded-md border-border">
      <CardContent className="space-y-4 pt-4">
        {isLoading || !data ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : (
          <>
            {data.fields.map((field) => (
              <BlockField
                key={field.key}
                field={field}
                value={current[field.key] ?? null}
                onChange={(next) =>
                  setValues({ ...current, [field.key]: next })
                }
              />
            ))}
            <div className="flex items-center gap-2 border-t border-border pt-4">
              <Button
                size="sm"
                className="h-9"
                onClick={() => save.mutate(current)}
                disabled={!dirty || save.isLoading}
              >
                {save.isLoading ? "Saving…" : "Save changes"}
              </Button>
              {dirty && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9"
                  onClick={() => setValues(null)}
                >
                  Discard
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
