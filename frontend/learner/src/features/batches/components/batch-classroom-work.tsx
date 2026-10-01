import Link from "next/link";
import {
  ClipboardList,
  ExternalLink,
  FileText,
  Megaphone,
  MessageCircleQuestion,
  Pin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TabsContent } from "@/components/ui/tabs";
import type {
  BatchAnnouncement,
  BatchDoubt,
  BatchDoubtStatus,
  BatchQuiz,
  BatchResource,
} from "@/lib/api/services/batches";
import { cn } from "@/lib/utils";
import { formatDateTime } from "../lib/batch-helpers";
import { batchPanelClass, batchRowClass, batchRowLinkClass, batchSectionLabelClass } from "../lib/batch-ui";
import { describeAttemptLimit } from "@/lib/attempts";

const DOUBT_STATUS_CLASS: Record<BatchDoubtStatus, string> = {
  ANSWERED: "border-primary/30 bg-primary/10 text-primary",
  OPEN: "border-border/80 bg-muted/60 text-muted-foreground",
  CLOSED: "border-border/80 bg-background text-muted-foreground",
};

function DoubtStatusPill({ status }: { status: BatchDoubtStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]",
        DOUBT_STATUS_CLASS[status],
      )}
    >
      {status === "ANSWERED" ? "Answered" : status === "OPEN" ? "Open" : "Closed"}
    </span>
  );
}

export function BatchResourcesTab({ resources }: { resources: BatchResource[] }) {
  return (
    <TabsContent value="resources" className={`${batchPanelClass} gap-4`}>
      {resources.length === 0 ? (
        <EmptyState
          title="No resources yet"
          description="DPP, notes, and reference PDFs will appear here."
          icon={<FileText />}
        />
      ) : (
        (["DPP", "NOTES", "REFERENCE"] as const).map((type) => {
          const list = resources.filter((r) => r.type === type);
          if (list.length === 0) return null;
          return (
            <section key={type}>
              <h3 className={`${batchSectionLabelClass} mb-3`}>
                {type === "DPP" ? "Daily practice" : type === "NOTES" ? "Notes" : "Reference"}
              </h3>
              <ul className="space-y-3">
                {list.map((r) => (
                  <li key={r.resourceId} className={batchRowClass}>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium line-clamp-1">
                        {r.dayNumber ? `Day ${r.dayNumber} — ` : ""}
                        {r.title}
                      </p>
                      {r.description ? (
                        <p className="line-clamp-1 text-sm text-muted-foreground">{r.description}</p>
                      ) : null}
                    </div>
                    <Button asChild size="sm" variant="outline" className="rounded-full">
                      <a href={r.fileUrl} target="_blank" rel="noreferrer">
                        <ExternalLink className="size-3.5" />
                        Open
                      </a>
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </TabsContent>
  );
}

export function BatchQuizzesTab({
  quizzes,
  slug,
}: {
  quizzes: BatchQuiz[];
  slug: string;
}) {
  return (
    <TabsContent value="quizzes" className={`${batchPanelClass} gap-3`}>
      {quizzes.length === 0 ? (
        <EmptyState
          title="No tests scheduled"
          description="When tests are published, they appear here."
          icon={<ClipboardList />}
        />
      ) : (
        quizzes.map((q) => {
          const score = q.myBestAttempt?.score;
          const max = q.myBestAttempt?.maxScore;
          const pct = score != null && max ? (score / max) * 100 : null;
          const passed = pct != null && pct >= Number(q.passingPercent);
          return (
            <Link key={q.quizId} href={`/batches/${slug}/quizzes/${q.quizId}`} className={batchRowLinkClass}>
              <div className="min-w-0 flex-1">
                <p className="font-display line-clamp-1 text-base font-medium">{q.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {q.durationMinutes} min · {describeAttemptLimit(q.maxAttempts)}
                </p>
              </div>
              {q.myBestAttempt && score != null && max != null ? (
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium">
                    {score} / {max}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {passed ? "Passed" : "Below pass"}
                  </p>
                </div>
              ) : (
                <span className="shrink-0 text-xs text-muted-foreground">Not attempted</span>
              )}
            </Link>
          );
        })
      )}
    </TabsContent>
  );
}

export function BatchDoubtsTab({
  doubts,
  slug,
  doubtTitle,
  doubtBody,
  onTitle,
  onBody,
  onPost,
  posting,
}: {
  doubts: BatchDoubt[];
  slug: string;
  doubtTitle: string;
  doubtBody: string;
  onTitle: (v: string) => void;
  onBody: (v: string) => void;
  onPost: () => void;
  posting: boolean;
}) {
  return (
    <TabsContent value="doubts" className={`${batchPanelClass} gap-4`}>
      <section className="rounded-xl border border-border/80 bg-card p-4">
        <h3 className="font-display mb-3 text-base font-medium">Ask a doubt</h3>
        <div className="space-y-2">
          <Input
            placeholder="Doubt title"
            value={doubtTitle}
            onChange={(e) => onTitle(e.target.value)}
          />
          <Textarea
            rows={3}
            placeholder="Describe your doubt clearly…"
            value={doubtBody}
            onChange={(e) => onBody(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              className="rounded-full"
              disabled={!doubtTitle.trim() || !doubtBody.trim() || posting}
              onClick={onPost}
            >
              Post
            </Button>
          </div>
        </div>
      </section>
      {doubts.length === 0 ? (
        <EmptyState
          title="No doubts yet"
          description="Be the first to ask. Official answers come from teachers/admins."
          icon={<MessageCircleQuestion />}
        />
      ) : (
        <ul className="space-y-2">
          {doubts.map((d) => {
            const authorName =
              [d.author.firstName, d.author.lastName].filter(Boolean).join(" ") || "Student";
            const replyLabel = `${d.replyCount} repl${d.replyCount === 1 ? "y" : "ies"}`;

            return (
              <li key={d.doubtId}>
                <Link
                  href={`/batches/${slug}/doubts/${d.doubtId}`}
                  className="group flex items-center gap-3 rounded-xl border border-border/80 bg-card px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 truncate font-display text-sm font-medium leading-tight">
                        {d.title}
                      </p>
                      <DoubtStatusPill status={d.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{d.body}</p>
                    <p className="mt-1 truncate text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80 sm:hidden">
                      {authorName}
                      {" · "}
                      {replyLabel}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      {replyLabel}
                    </p>
                    <p className="mt-0.5 max-w-[9rem] truncate text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80">
                      {authorName}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </TabsContent>
  );
}

export function BatchAnnouncementsTab({
  announcements,
}: {
  announcements: BatchAnnouncement[];
}) {
  return (
    <TabsContent value="announcements" className={`${batchPanelClass} gap-3`}>
      {announcements.length === 0 ? (
        <EmptyState
          title="No announcements yet"
          description="Your instructor will post updates here."
          icon={<Megaphone />}
        />
      ) : (
        announcements.map((a) => (
          <article key={a.announcementId} className={`${batchRowClass} flex-col items-stretch`}>
            <div className="mb-1 flex items-center gap-2">
              {a.pinned ? <Pin className="size-3.5 text-primary" /> : null}
              <h4 className="font-display text-base font-medium">{a.title}</h4>
            </div>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">{a.body}</p>
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
              {formatDateTime(a.createdAt)}
            </p>
          </article>
        ))
      )}
    </TabsContent>
  );
}
