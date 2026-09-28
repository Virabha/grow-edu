"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BlockField,
  type BlockFieldSpec,
  type BlockValue,
} from "@/components/admin/block-field";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import { contentBlockSchema } from "@/components/admin/block-schema";
import { fieldErrors, scopedErrors } from "@/features/landing-studio/landing-schema";

interface BlockResponse {
  key: string;
  meta: { title: string; description: string };
  fields: BlockFieldSpec[];
  values: Record<string, BlockValue>;
}

type FieldGroup = {
  id: string;
  title: string;
  prefixes: string[];
  test: (key: string) => boolean;
};

const FIELD_GROUPS: Record<string, FieldGroup[]> = {
  "page-chrome": [
    { id: "about", title: "About", prefixes: ["About"], test: (key) => key.startsWith("about") },
    {
      id: "instructors",
      title: "Instructors",
      prefixes: ["Instructors"],
      test: (key) => key.startsWith("instructors"),
    },
    {
      id: "services",
      title: "Services",
      prefixes: ["Services"],
      test: (key) => key.startsWith("services"),
    },
    { id: "blog", title: "Blog", prefixes: ["Blog"], test: (key) => key.startsWith("blog") },
  ],
  "workshop-cta": [
    {
      id: "heading",
      title: "Heading",
      prefixes: ["Section"],
      test: (key) => key.startsWith("heading") || key === "subheading",
    },
    {
      id: "learners",
      title: "Learners",
      prefixes: ["Learner"],
      test: (key) => key.startsWith("learner"),
    },
    {
      id: "instructors",
      title: "Instructors",
      prefixes: ["Instructor"],
      test: (key) => key.startsWith("instructor"),
    },
  ],
};

function shortLabel(label: string, prefixes: string[]) {
  for (const prefix of prefixes) {
    const withSpace = `${prefix} `;
    if (!label.toLowerCase().startsWith(withSpace.toLowerCase())) continue;
    const rest = label.slice(withSpace.length);
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return label;
}

function groupForError(groups: FieldGroup[] | undefined, errors: Record<string, string>) {
  const first = Object.keys(errors)[0]?.split(".")[0] ?? "";
  return groups?.find((group) => group.test(first));
}

export function ContentBlockForm({ blockKey }: { blockKey: string }) {
  const queryClient = useQueryClient();
  const [values, setValues] = React.useState<Record<string, BlockValue> | null>(
    null,
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [checked, setChecked] = React.useState(false);
  const groups = FIELD_GROUPS[blockKey];
  const [tab, setTab] = React.useState(groups?.[0]?.id ?? "");

  React.useEffect(() => {
    setTab(groups?.[0]?.id ?? "");
    setChecked(false);
    setErrors({});
    setValues(null);
  }, [blockKey, groups]);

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

  const blockSignature = JSON.stringify(current);
  React.useEffect(() => {
    if (!checked || !data) return;
    const parsed = contentBlockSchema(data.fields).safeParse(JSON.parse(blockSignature));
    setErrors(parsed.success ? {} : fieldErrors(parsed.error));
  }, [checked, blockSignature, data]);

  const saveActions = (
    <>
      <Button
        size="sm"
        className="h-9"
        onClick={() => {
          if (!data) return;
          const parsed = contentBlockSchema(data.fields).safeParse(current);
          if (!parsed.success) {
            const next = fieldErrors(parsed.error);
            setChecked(true);
            setErrors(next);
            const match = groupForError(groups, next);
            if (match) setTab(match.id);
            toast.error("Fix the highlighted fields before saving");
            return;
          }
          setChecked(false);
          setErrors({});
          save.mutate(current);
        }}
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
    </>
  );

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
            <div className="flex items-center gap-2">{saveActions}</div>
            {groups ? (
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                  {groups.map((group) => {
                    const hasError = Object.keys(errors).some((path) =>
                      group.test(path.split(".")[0] ?? ""),
                    );
                    return (
                      <TabsTrigger key={group.id} value={group.id}>
                        {group.title}
                        {hasError ? (
                          <span className="ml-1.5 size-1.5 rounded-full bg-destructive" />
                        ) : null}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
                {groups.map((group) => (
                  <TabsContent
                    key={group.id}
                    value={group.id}
                    forceMount
                    className="mt-4 space-y-4 data-[state=inactive]:hidden"
                  >
                    {data.fields
                      .filter((field) => group.test(field.key))
                      .map((field) => (
                        <BlockField
                          key={field.key}
                          field={{ ...field, label: shortLabel(field.label, group.prefixes) }}
                          value={current[field.key] ?? null}
                          error={errors[field.key]}
                          itemErrors={scopedErrors(errors, field.key)}
                          onChange={(next) => {
                            setValues({ ...current, [field.key]: next });
                          }}
                        />
                      ))}
                  </TabsContent>
                ))}
              </Tabs>
            ) : (
              data.fields.map((field) => (
                <BlockField
                  key={field.key}
                  field={field}
                  value={current[field.key] ?? null}
                  error={errors[field.key]}
                  itemErrors={scopedErrors(errors, field.key)}
                  onChange={(next) => {
                    setValues({ ...current, [field.key]: next });
                  }}
                />
              ))
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
