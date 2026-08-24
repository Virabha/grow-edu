"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { FormSheet } from "@/components/ui/form-sheet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import {
  useCreateBatchSubject,
  useUpdateBatchSubject,
} from "../hooks/use-batches";
import type { BatchSubject } from "../types";
import { getApiError } from "@/lib/api/errors";

const FIELD_CLS = "h-9 text-sm";
const LABEL_CLS = "text-xs font-medium";

const DEFAULT_COLOR = "#2563eb";

const PRESET_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0891b2",
  "#475569",
  "#1e293b",
];

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Invalid color")
    .optional()
    .or(z.literal("")),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

type Values = z.infer<typeof schema>;

const defaults: Values = { name: "", color: DEFAULT_COLOR, displayOrder: 0 };

function ColorPickerField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const current = value || DEFAULT_COLOR;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input shadow-sm">
        <span
          className="block h-full w-full rounded-[5px]"
          style={{ background: current }}
        />
        <input
          type="color"
          value={current}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      <span className="font-mono text-xs uppercase text-muted-foreground tabular-nums">
        {current}
      </span>
      <div className="flex flex-wrap items-center gap-1 sm:ml-auto">
        {PRESET_COLORS.map((c) => {
          const isActive = current.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              aria-label={c}
              onClick={() => onChange(c)}
              className={cn(
                "size-4 rounded-full border border-border/60 transition-transform hover:scale-110",
                isActive && "ring-2 ring-offset-1 ring-offset-background",
              )}
              style={{
                background: c,
                boxShadow: isActive ? `0 0 0 1.5px ${c}` : undefined,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function SubjectFormDialog(props: {
  batchId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject?: BatchSubject | null;
}) {
  const { batchId, open, onOpenChange, subject } = props;
  const isEditing = !!subject;
  const create = useCreateBatchSubject(batchId);
  const update = useUpdateBatchSubject(batchId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (!open) return;
    if (subject) {
      form.reset({
        name: subject.name,
        color: subject.color ?? DEFAULT_COLOR,
        displayOrder: subject.displayOrder,
      });
    } else {
      form.reset(defaults);
    }
  }, [open, subject, form]);

  const isPending = create.isPending || update.isPending;

  async function onSubmit(values: Values) {
    try {
      const payload = {
        name: values.name.trim(),
        color: values.color?.trim() || undefined,
        displayOrder: values.displayOrder,
      };
      if (isEditing && subject) {
        await update.mutateAsync({ subjectId: subject.subjectId, dto: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (err) {
      const apiError = getApiError(err);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit subject" : "New subject"}
      description="Group sessions by topic."
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isEditing ? "Save" : "Add"}
      submitting={isPending}
      size="sm"
    >
      <Form {...form}>
        <div className="space-y-2.5">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Name</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} placeholder="Physics" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="color"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Color</FormLabel>
                <FormControl>
                  <ColorPickerField
                    value={field.value || ""}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="displayOrder"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Order</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    {...field}
                    className={cn(FIELD_CLS, "w-24")}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}
