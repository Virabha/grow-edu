"use client";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { usePublishProblem } from "../hooks/use-coding";
import type { ProblemDetail } from "../types";

interface CheckItemProps {
  ok: boolean;
  label: string;
}

function CheckItem({ ok, label }: CheckItemProps) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0 text-destructive" />
      )}
      <span className={ok ? "text-foreground" : "text-muted-foreground"}>{label}</span>
    </div>
  );
}

export function PublishSection({
  problem,
  readOnly = false,
}: {
  problem: ProblemDetail;
  readOnly?: boolean;
}) {
  const publish = usePublishProblem(problem.problemId);

  const isFrontend = problem.kind === "FRONTEND";
  const hasAssertion = problem.assertions.length > 0;
  const hasEditorial = problem.editorial !== null;
  const isAlreadyPublished = problem.status === "PUBLISHED";

  const canPublishFrontend = isFrontend && hasAssertion && hasEditorial;
  const canPublishAlgorithmic = !isFrontend && problem.status === "VALIDATED" && hasEditorial;

  return (
    <div className="space-y-4">
      {isFrontend ? (
        <>
          <p className="text-sm text-muted-foreground">
            A <strong>Frontend</strong> problem can be published once it has at least one
            assertion and a complete editorial.
          </p>
          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <CheckItem
              ok={problem.statement.length > 0}
              label="Statement has at least one block"
            />
            <CheckItem ok={hasAssertion} label="At least one assertion added" />
            <CheckItem ok={hasEditorial} label="Editorial saved" />
          </div>
          {isAlreadyPublished ? (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                This problem is already <strong>Published</strong> and visible to learners.
              </AlertDescription>
            </Alert>
          ) : (
            <Button
              className="h-9"
              disabled={!canPublishFrontend || publish.isLoading || readOnly}
              onClick={() => publish.mutate()}
            >
              {publish.isLoading ? "Publishing…" : "Publish problem"}
            </Button>
          )}
          {!canPublishFrontend && !isAlreadyPublished && (
            <p className="text-xs text-muted-foreground">
              Complete all checklist items above before publishing.
            </p>
          )}
        </>
      ) : (
        <>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Code execution not configured.</strong> Validation requires
              CODE_EXECUTION_URL and CODE_EXECUTION_TOKEN in backend/.env — run bash
              infra/judge0-up.sh (needs Docker) for Judge0, or build services/executor
              with CODE_EXECUTION_PROVIDER=http.
            </AlertDescription>
          </Alert>
          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <CheckItem
              ok={problem.statement.length > 0}
              label="Statement has at least one block"
            />
            <CheckItem ok={problem.cases.length > 0} label="At least one test case added" />
            <CheckItem ok={hasEditorial} label="Editorial saved" />
            <CheckItem ok={problem.status === "VALIDATED"} label="Problem validated" />
          </div>
          {isAlreadyPublished ? (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                This problem is already <strong>Published</strong> and visible to learners.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Button
                className="h-9"
                disabled={!canPublishAlgorithmic || publish.isLoading || readOnly}
                onClick={() => publish.mutate()}
              >
                {publish.isLoading ? "Publishing…" : "Publish problem"}
              </Button>
              {!canPublishAlgorithmic && (
                <p className="text-xs text-muted-foreground">
                  {problem.status !== "VALIDATED"
                    ? "Validate the problem against the reference solution before publishing."
                    : "Add an editorial before publishing."}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
