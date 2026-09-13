"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Play, Save, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DatePicker,
  formatDateOnly,
  parseDateOnly,
} from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { getApiError } from "@/lib/api/errors";
import {
  useReportPalette,
  useRunReport,
  useSaveReport,
} from "../hooks/use-reporting";
import type { ReportRow } from "../types";

function cellDisplay(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "—";
  return String(val);
}

const saveSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title is too long"),
});

type SaveForm = z.infer<typeof saveSchema>;

interface SaveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (title: string) => Promise<void>;
  isSaving: boolean;
}

function SaveDialog({ open, onOpenChange, onSave, isSaving }: SaveDialogProps) {
  const form = useForm<SaveForm>({
    resolver: zodResolver(saveSchema),
    defaultValues: { title: "" },
  });

  const onSubmit = async (values: SaveForm) => {
    await onSave(values.title);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save report</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            id="save-report-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Report name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Monthly enrolments by source"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="save-report-form"
            disabled={isSaving}
            className="gap-1.5"
          >
            {isSaving && <Loader2 className="size-3.5 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ReportBuilderTab() {
  const { data: palette, isLoading: paletteLoading } = useReportPalette();
  const runReport = useRunReport();
  const saveReport = useSaveReport();

  const [selectedDimensions, setSelectedDimensions] = useState<string[]>([]);
  const [selectedMeasures, setSelectedMeasures] = useState<string[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [results, setResults] = useState<ReportRow[] | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);

  const toggleDimension = (key: string) => {
    setSelectedDimensions((prev) =>
      prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key],
    );
    setResults(null);
  };

  const toggleMeasure = (key: string) => {
    setSelectedMeasures((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key],
    );
    setResults(null);
  };

  const handleRun = async () => {
    try {
      const rows = await runReport.mutateAsync({
        dimensions: selectedDimensions,
        measures: selectedMeasures,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setResults(rows);
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  const handleSave = async (title: string) => {
    try {
      await saveReport.mutateAsync({
        title,
        dimensions: selectedDimensions,
        measures: selectedMeasures,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setSaveOpen(false);
      toast.success("Report saved.");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  const columns = [...selectedDimensions, ...selectedMeasures];
  const columnDefs: DataTableColumn<ReportRow>[] = columns.map((col) => ({
    key: col,
    header: <span className="font-mono text-xs">{col}</span>,
    cell: (row) => cellDisplay(row[col]),
  }));
  const hasSelection =
    selectedDimensions.length > 0 || selectedMeasures.length > 0;

  if (paletteLoading) {
    return (
      <div className="rounded-md border border-border bg-card p-5 space-y-3">
        <Skeleton className="h-5 w-28" />
        <div className="flex gap-3">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-36" />
        </div>
        <Skeleton className="h-5 w-24 mt-2" />
        <div className="flex gap-3">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>
    );
  }

  if (!palette) {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
        Failed to load the dimension and measure palette. Refresh to retry.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-border bg-card p-5 space-y-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">
            Dimensions
          </p>
          <div className="flex flex-wrap gap-2">
            {palette.dimensions.map((dim) => {
              const checked = selectedDimensions.includes(dim);
              return (
                <div
                  key={dim}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                    checked
                      ? "border-primary/40 bg-primary/5"
                      : "border-border hover:bg-muted/40"
                  }`}
                  onClick={() => toggleDimension(dim)}
                >
                  <Checkbox
                    id={`dim-${dim}`}
                    checked={checked}
                    onCheckedChange={() => toggleDimension(dim)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <label
                    htmlFor={`dim-${dim}`}
                    className="font-mono text-xs cursor-pointer"
                  >
                    {dim}
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">
            Measures
          </p>
          <div className="flex flex-wrap gap-2">
            {palette.measures.map((measure) => {
              const checked = selectedMeasures.includes(measure);
              return (
                <div
                  key={measure}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                    checked
                      ? "border-primary/40 bg-primary/5"
                      : "border-border hover:bg-muted/40"
                  }`}
                  onClick={() => toggleMeasure(measure)}
                >
                  <Checkbox
                    id={`measure-${measure}`}
                    checked={checked}
                    onCheckedChange={() => toggleMeasure(measure)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <label
                    htmlFor={`measure-${measure}`}
                    className="font-mono text-xs cursor-pointer"
                  >
                    {measure}
                  </label>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-3">
            Date range (optional)
          </p>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1">
              <Label
                htmlFor="builder-from-date"
                className="text-xs text-muted-foreground"
              >
                From
              </Label>
              <DatePicker
                id="builder-from-date"
                value={parseDateOnly(fromDate)}
                onChange={(date) => setFromDate(date ? formatDateOnly(date) : "")}
                placeholder="From"
                className="h-8 w-40 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="builder-to-date"
                className="text-xs text-muted-foreground"
              >
                To
              </Label>
              <DatePicker
                id="builder-to-date"
                value={parseDateOnly(toDate)}
                onChange={(date) => setToDate(date ? formatDateOnly(date) : "")}
                placeholder="To"
                className="h-8 w-40 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            onClick={handleRun}
            disabled={runReport.isLoading || !hasSelection}
            className="gap-1.5"
          >
            {runReport.isLoading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Play className="size-3.5" />
            )}
            Run
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSaveOpen(true)}
            disabled={saveReport.isLoading || !hasSelection}
            className="gap-1.5"
          >
            <Save className="size-3.5" />
            Save
          </Button>
        </div>
      </div>

      {results !== null && (
        <DataTable
          data={results}
          columns={columnDefs}
          rowKey={(_, i) => String(i)}
          isLoading={false}
          empty={{
            title: "No rows matched",
            description: "No rows matched your filters.",
          }}
          fillHeight={false}
          pagination={{
            page: 1,
            totalPages: 1,
            onPageChange: () => {},
            totalItems: results.length,
            itemLabel: results.length === 1 ? "row" : "rows",
          }}
        />
      )}

      <SaveDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        onSave={handleSave}
        isSaving={saveReport.isLoading}
      />
    </div>
  );
}
