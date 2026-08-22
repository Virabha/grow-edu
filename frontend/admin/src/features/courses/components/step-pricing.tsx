"use client";

import { useCallback } from "react";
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
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useUpdateBatch } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import { getApiError } from "@/lib/api/errors";

const schema = z.object({
  isFree: z.boolean(),
  price: z.coerce.number().min(0, "Price must be 0 or more"),
  compareAtPrice: z.coerce.number().min(0).optional(),
  currency: z.string().min(1, "Currency is required"),
});

type Values = z.infer<typeof schema>;

interface StepPricingProps {
  batch: Batch;
  onUpdated: (batch: Batch) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function StepPricing({
  batch,
  onUpdated,
  onPrev,
  onNext,
}: StepPricingProps) {
  const updateBatch = useUpdateBatch();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      isFree: batch.price === 0,
      price: batch.price,
      compareAtPrice: batch.compareAtPrice ?? undefined,
      currency: batch.currency ?? "INR",
    },
  });

  const isFree = form.watch("isFree");
  const isPending = updateBatch.isPending;

  const onSubmit = useCallback(
    async (values: Values) => {
      try {
        const updated = await updateBatch.mutateAsync({
          batchId: batch.batchId,
          dto: {
            price: values.isFree ? 0 : values.price,
            compareAtPrice: values.isFree ? undefined : values.compareAtPrice,
            currency: values.currency.trim(),
          },
        });
        onUpdated(updated);
        onNext();
      } catch (err: unknown) {
        const apiError = getApiError(err);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          form.setError(field as FieldPath<Values>, {
            type: "server",
            message,
          });
        }
        if (Object.keys(apiError.fieldErrors).length === 0) {
          toast.error(apiError.message);
        }
      }
    },
    [batch.batchId, form, onNext, onUpdated, updateBatch],
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FormField
          control={form.control}
          name="isFree"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3">
                <Switch
                  checked={field.value}
                  onCheckedChange={(v) => {
                    field.onChange(v);
                    if (v) form.setValue("price", 0);
                  }}
                  id="is-free"
                />
                <Label htmlFor="is-free" className="cursor-pointer text-sm">
                  This course is free
                </Label>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {!isFree && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">Currency</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="h-9"
                      placeholder="INR"
                      maxLength={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">
                    Price <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="number"
                      min={0}
                      step="0.01"
                      className="h-9"
                      placeholder="999"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="compareAtPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">
                    Compare-at price
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      className="h-9"
                      placeholder="1499 (optional)"
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        {isFree && (
          <p className="text-sm text-muted-foreground">
            Students can enrol at no charge. You can change this later.
          </p>
        )}

        <div className="flex justify-between pt-2">
          <Button type="button" variant="outline" onClick={onPrev}>
            Back
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Save pricing & continue
          </Button>
        </div>
      </form>
    </Form>
  );
}
