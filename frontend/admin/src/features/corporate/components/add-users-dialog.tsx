"use client";
import { useState, useRef } from "react";
import { Loader2, Upload, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { getApiError } from "@/lib/api/errors";
import {
  useAddRosterMember,
  useBulkRosterUpload,
  useUploadResult,
  type BulkUploadResult,
  type MyContract,
} from "../hooks/use-corporate";

interface AddUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contracts: MyContract[];
  defaultContractId?: string;
}

function seatsUnavailableReason(contract: MyContract | undefined): string | null {
  if (!contract) {
    return "Pick a contract — seats are assigned against a single contract.";
  }
  if (contract.status !== "ACTIVE" && contract.status !== "EXPIRING") {
    return `This contract is ${contract.status.toLowerCase().replace(/_/g, " ")}, so its seats cannot be assigned. Contact grotutor to activate it.`;
  }
  if (contract.seatsRemaining <= 0) {
    return `All ${contract.seatCount} seat${contract.seatCount === 1 ? "" : "s"} on this contract are claimed. Remove a member to free one, or ask grotutor for more.`;
  }
  return null;
}

function parseCSV(
  text: string,
): Array<{ email?: string; firstName?: string; lastName?: string }> {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0) return [];
  const first = lines[0]?.toLowerCase() ?? "";
  const hasHeader =
    first.includes("email") || first.includes("first") || first.includes("last");
  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines
    .filter((l) => l.trim() !== "")
    .map((line) => {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const [email, firstName, lastName] = hasHeader
        ? [cols[0], cols[1], cols[2]]
        : [cols[0], cols[1], cols[2]];
      return {
        email: email || undefined,
        firstName: firstName || undefined,
        lastName: lastName || undefined,
      };
    });
}

function UploadProgress({
  contractId,
  uploadId,
  onDone,
}: {
  contractId: string;
  uploadId: string;
  onDone: () => void;
}) {
  const { data } = useUploadResult(contractId, uploadId, true);

  if (!data) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Processing…
      </div>
    );
  }

  if (data.status === "PROCESSING") {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Processing {data.rowCount} row{data.rowCount === 1 ? "" : "s"}…
      </div>
    );
  }

  const results = data.rowResults ?? [];
  const added = results.filter((r) => r.status === "ADDED").length;
  const existing = results.filter((r) => r.status === "EXISTING").length;
  const failed = results.filter(
    (r) => r.status === "INVALID" || r.status === "SEAT_POOL_EXHAUSTED" || r.status === "CONTRACT_NOT_ACTIVE",
  ).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-sm">
        {added > 0 && (
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
            {added} added
          </Badge>
        )}
        {existing > 0 && (
          <Badge variant="secondary">{existing} already enrolled</Badge>
        )}
        {failed > 0 && (
          <Badge variant="destructive">{failed} failed</Badge>
        )}
      </div>
      {failed > 0 && (
        <ul className="space-y-1 text-xs text-destructive">
          {results
            .filter((r) => r.status !== "ADDED" && r.status !== "EXISTING")
            .slice(0, 5)
            .map((r) => (
              <li key={r.row}>
                Row {r.row + 1}: {r.email ?? "(no email)"} — {r.reason ?? r.status}
              </li>
            ))}
          {failed > 5 && (
            <li className="text-muted-foreground">…and {failed - 5} more</li>
          )}
        </ul>
      )}
      <Button size="sm" onClick={onDone}>
        Done
      </Button>
    </div>
  );
}

export function AddUsersDialog({
  open,
  onOpenChange,
  contracts,
  defaultContractId,
}: AddUsersDialogProps) {
  const activeContracts = contracts.filter(
    (c) => c.status === "ACTIVE" || c.status === "EXPIRING",
  );
  const [contractId, setContractId] = useState(
    defaultContractId ?? activeContracts[0]?.contractId ?? contracts[0]?.contractId ?? "",
  );
  const [manualEmail, setManualEmail] = useState("");
  const [manualFirst, setManualFirst] = useState("");
  const [manualLast, setManualLast] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [csvPreview, setCsvPreview] = useState<
    Array<{ email?: string; firstName?: string; lastName?: string }>
  >([]);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<{
    uploadId: string;
    contractId: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addMember = useAddRosterMember();
  const bulkUpload = useBulkRosterUpload();

  function handleClose() {
    setManualEmail("");
    setManualFirst("");
    setManualLast("");
    setManualError(null);
    setCsvPreview([]);
    setCsvError(null);
    setUploadState(null);
    if (fileRef.current) fileRef.current.value = "";
    onOpenChange(false);
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setManualError(null);
    const email = manualEmail.trim();
    if (!email) {
      setManualError("Email is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setManualError("Enter a valid email address");
      return;
    }
    if (!contractId) {
      setManualError("Select a contract first");
      return;
    }
    addMember.mutate(
      {
        contractId,
        email,
        firstName: manualFirst.trim() || undefined,
        lastName: manualLast.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(`${email} added to the roster`);
          setManualEmail("");
          setManualFirst("");
          setManualLast("");
        },
        onError: (err) => {
          const { message } = getApiError(err, "Could not add user");
          setManualError(message);
        },
      },
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setCsvError(null);
    setCsvPreview([]);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const rows = parseCSV(evt.target?.result as string);
        if (rows.length === 0) {
          setCsvError("No rows found in the file");
          return;
        }
        setCsvPreview(rows.slice(0, 200));
      } catch {
        setCsvError("Could not parse the file");
      }
    };
    reader.readAsText(file);
  }

  function handleBulkSubmit() {
    if (!contractId) {
      setCsvError("Select a contract first");
      return;
    }
    if (csvPreview.length === 0) {
      setCsvError("Upload a CSV file first");
      return;
    }
    bulkUpload.mutate(
      { contractId, rows: csvPreview },
      {
        onSuccess: (result: BulkUploadResult) => {
          setUploadState({ uploadId: result.uploadId, contractId });
          setCsvPreview([]);
          if (fileRef.current) fileRef.current.value = "";
        },
        onError: (err) => {
          const { message } = getApiError(err, "Bulk upload failed");
          setCsvError(message);
        },
      },
    );
  }

  const selectedContract = contracts.find((c) => c.contractId === contractId);
  const blockedReason = seatsUnavailableReason(selectedContract);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Users</DialogTitle>
          <DialogDescription>
            Add learners to your organisation&apos;s roster. They will be enrolled in all batches attached to the selected contract.
          </DialogDescription>
        </DialogHeader>

        {contracts.length > 1 && (
          <FormField label="Contract">
            <select
              value={contractId}
              onChange={(e) => setContractId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {contracts.map((c) => (
                <option key={c.contractId} value={c.contractId}>
                  {c.title} ({c.seatsRemaining} seats left)
                </option>
              ))}
            </select>
          </FormField>
        )}

        {selectedContract && (
          <p className="text-xs text-muted-foreground">
            {selectedContract.seatsRemaining} of {selectedContract.seatCount} seats remaining
          </p>
        )}

        {blockedReason && (
          <p
            id="add-users-blocked-reason"
            className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
          >
            {blockedReason}
          </p>
        )}

        {uploadState ? (
          <UploadProgress
            contractId={uploadState.contractId}
            uploadId={uploadState.uploadId}
            onDone={handleClose}
          />
        ) : (
          <Tabs defaultValue="manual">
            <TabsList className="w-full">
              <TabsTrigger value="manual" className="flex-1">
                <UserPlus className="mr-1.5 size-3.5" />
                Single user
              </TabsTrigger>
              <TabsTrigger value="csv" className="flex-1">
                <Upload className="mr-1.5 size-3.5" />
                CSV upload
              </TabsTrigger>
            </TabsList>

            <TabsContent value="manual" className="mt-3">
              <form onSubmit={handleManualSubmit} noValidate className="space-y-2.5">
                <FormField label="Email" required error={manualError ?? undefined}>
                  <Input
                    type="email"
                    value={manualEmail}
                    onChange={(e) => {
                      setManualEmail(e.target.value);
                      setManualError(null);
                    }}
                    placeholder="learner@example.com"
                    autoComplete="off"
                  />
                </FormField>
                <div className="grid grid-cols-2 gap-2">
                  <FormField label="First name">
                    <Input
                      value={manualFirst}
                      onChange={(e) => setManualFirst(e.target.value)}
                      placeholder="First"
                    />
                  </FormField>
                  <FormField label="Last name">
                    <Input
                      value={manualLast}
                      onChange={(e) => setManualLast(e.target.value)}
                      placeholder="Last"
                    />
                  </FormField>
                </div>
                <Button
                  type="submit"
                  disabled={addMember.isPending || blockedReason !== null}
                  aria-describedby={
                    blockedReason ? "add-users-blocked-reason" : undefined
                  }
                  className="w-full"
                >
                  {addMember.isPending ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Adding…
                    </>
                  ) : (
                    "Add to roster"
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="csv" className="mt-3 space-y-3">
              <p className="text-xs text-muted-foreground">
                Upload a CSV with columns: <code className="font-mono">email, firstName, lastName</code>. First row may be a header.
              </p>
              <Input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              {csvError && (
                <p className="text-xs text-destructive">{csvError}</p>
              )}
              {csvPreview.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">
                    {csvPreview.length} row{csvPreview.length === 1 ? "" : "s"} ready to upload
                  </p>
                  <div className="max-h-32 overflow-y-auto rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                    {csvPreview.slice(0, 8).map((r, i) => (
                      <div key={i} className="font-mono text-[11px] text-muted-foreground">
                        {r.email ?? "(no email)"}
                        {r.firstName ? ` · ${r.firstName}` : ""}
                        {r.lastName ? ` ${r.lastName}` : ""}
                      </div>
                    ))}
                    {csvPreview.length > 8 && (
                      <div className="text-[11px] text-muted-foreground">…and {csvPreview.length - 8} more</div>
                    )}
                  </div>
                  <Button
                    onClick={handleBulkSubmit}
                    disabled={bulkUpload.isPending || blockedReason !== null}
                    aria-describedby={
                      blockedReason ? "add-users-blocked-reason" : undefined
                    }
                    className="w-full"
                  >
                    {bulkUpload.isPending ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        Uploading…
                      </>
                    ) : (
                      `Upload ${csvPreview.length} user${csvPreview.length === 1 ? "" : "s"}`
                    )}
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
