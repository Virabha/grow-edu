"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Play,
  Download,
  Clock,
  Share2,
  Trash2,
  Loader2,
  FileBarChart,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiError } from "@/lib/api/errors";
import { reportingApi } from "../api/reporting.api";
import {
  useDeleteSavedReport,
  useRunSavedReport,
  useSavedReports,
  useScheduleSavedReport,
  useShareSavedReport,
} from "../hooks/use-reporting";
import type { ReportRow, SavedReport, ScheduleCadence } from "../types";

function cellDisplay(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return "—";
  return String(val);
}

const CADENCES: ScheduleCadence[] = ["DAILY", "WEEKLY", "MONTHLY"];

const scheduleSchema = z.object({
  cadence: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
});

type ScheduleForm = z.infer<typeof scheduleSchema>;

const shareSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

type ShareForm = z.infer<typeof shareSchema>;

interface ResultsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: SavedReport | null;
  rows: ReportRow[];
}

function ResultsDialog({ open, onOpenChange, report, rows }: ResultsDialogProps) {
  if (!report) return null;
  const columns = [
    ...(report.definition.dimensions ?? []),
    ...(report.definition.measures ?? []),
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{report.title}</DialogTitle>
        </DialogHeader>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No rows matched.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="border-b-border/70">
                  {columns.map((col) => (
                    <TableHead key={col} className="font-mono text-xs">
                      {col}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i} className="border-b-border/60">
                    {columns.map((col) => (
                      <TableCell key={col} className="text-sm">
                        {cellDisplay(row[col])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {rows.length} row{rows.length === 1 ? "" : "s"}
        </p>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
}

function ScheduleDialog({ open, onOpenChange, reportId }: ScheduleDialogProps) {
  const scheduleReport = useScheduleSavedReport();
  const form = useForm<ScheduleForm>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: { cadence: "WEEKLY" },
  });

  const onSubmit = async (values: ScheduleForm) => {
    try {
      await scheduleReport.mutateAsync({
        reportId,
        cadence: values.cadence,
      });
      onOpenChange(false);
      toast.success("Schedule saved.");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule report</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            id="schedule-report-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="cadence"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cadence</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select cadence" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CADENCES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c.charAt(0) + c.slice(1).toLowerCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
            disabled={scheduleReport.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="schedule-report-form"
            disabled={scheduleReport.isPending}
            className="gap-1.5"
          >
            {scheduleReport.isPending && (
              <Loader2 className="size-3.5 animate-spin" />
            )}
            Save schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
}

function ShareDialog({ open, onOpenChange, reportId }: ShareDialogProps) {
  const shareReport = useShareSavedReport();
  const form = useForm<ShareForm>({
    resolver: zodResolver(shareSchema),
    defaultValues: { userId: "" },
  });

  const onSubmit = async (values: ShareForm) => {
    try {
      await shareReport.mutateAsync({ reportId, grantedTo: values.userId });
      onOpenChange(false);
      form.reset();
      toast.success("Report shared.");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share report</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            id="share-report-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User ID</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter the recipient's user ID"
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
            disabled={shareReport.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="share-report-form"
            disabled={shareReport.isPending}
            className="gap-1.5"
          >
            {shareReport.isPending && (
              <Loader2 className="size-3.5 animate-spin" />
            )}
            Share
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SavedReportsTab() {
  const { data: savedReports, isLoading } = useSavedReports();
  const runSavedReport = useRunSavedReport();
  const deleteReport = useDeleteSavedReport();

  const [resultsOpen, setResultsOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<SavedReport | null>(null);
  const [activeRows, setActiveRows] = useState<ReportRow[]>([]);
  const [scheduleReportId, setScheduleReportId] = useState<string | null>(null);
  const [shareReportId, setShareReportId] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const handleRun = async (report: SavedReport) => {
    try {
      const rows = await runSavedReport.mutateAsync(report.reportId);
      setActiveReport(report);
      setActiveRows(rows);
      setResultsOpen(true);
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  const handleExport = async (report: SavedReport) => {
    setExportingId(report.reportId);
    try {
      const rows = await reportingApi.exportSavedReport(report.reportId);
      const { exportToCSV } = await import("@/lib/utils/export");
      exportToCSV(rows, report.title.replace(/\s+/g, "_"));
    } catch (err) {
      toast.error(getApiError(err).message);
    } finally {
      setExportingId(null);
    }
  };

  const handleDelete = async (reportId: string) => {
    try {
      await deleteReport.mutateAsync(reportId);
      toast.success("Report deleted.");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const reports = savedReports ?? [];

  if (reports.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center">
        <FileBarChart className="mx-auto size-8 text-muted-foreground/40" />
        <p className="font-display mt-3 text-lg font-medium text-foreground">
          No saved reports
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Build a report in the Report Builder tab and save it to see it here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <ul className="divide-y divide-border/70">
          {reports.map((report) => (
            <li
              key={report.reportId}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {report.title}
                </p>
                <p className="mt-0.5 text-[11px] uppercase tracking-widest text-muted-foreground">
                  {report.owned ? "Owned" : "Shared"} ·{" "}
                  {report.definition.dimensions.join(", ") || "—"} /{" "}
                  {report.definition.measures.join(", ") || "—"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRun(report)}
                  disabled={runSavedReport.isPending}
                  className="gap-1.5"
                >
                  {runSavedReport.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Play className="size-3.5" />
                  )}
                  Run
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExport(report)}
                  disabled={exportingId === report.reportId}
                  className="gap-1.5"
                >
                  {exportingId === report.reportId ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Download className="size-3.5" />
                  )}
                  Export
                </Button>
                {report.owned && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setScheduleReportId(report.reportId)}
                      className="gap-1.5"
                    >
                      <Clock className="size-3.5" />
                      Schedule
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShareReportId(report.reportId)}
                      className="gap-1.5"
                    >
                      <Share2 className="size-3.5" />
                      Share
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(report.reportId)}
                      disabled={deleteReport.isPending}
                      className="gap-1.5 text-destructive hover:border-destructive/40 hover:bg-destructive/5"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <ResultsDialog
        open={resultsOpen}
        onOpenChange={setResultsOpen}
        report={activeReport}
        rows={activeRows}
      />

      {scheduleReportId && (
        <ScheduleDialog
          open={!!scheduleReportId}
          onOpenChange={(open) => {
            if (!open) setScheduleReportId(null);
          }}
          reportId={scheduleReportId}
        />
      )}

      {shareReportId && (
        <ShareDialog
          open={!!shareReportId}
          onOpenChange={(open) => {
            if (!open) setShareReportId(null);
          }}
          reportId={shareReportId}
        />
      )}
    </>
  );
}
