"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { useExecutionStatus } from "../hooks/use-coding";

export function ExecutionUnconfiguredNotice() {
  const { data: status, isError } = useExecutionStatus();

  if (
    !isError &&
    (status === undefined ||
      (status.configured && status.reachable === true))
  ) {
    return null;
  }

  const message =
    status?.message ??
    "Code execution is not available right now. Validation and publishing are disabled until an administrator enables it.";

  return (
    <Alert>
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
