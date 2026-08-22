"use client";

import { useState } from "react";
import {
  Download,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  PenLine,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useLessonNote,
  useUpsertLessonNote,
  useDeleteLessonNote,
} from "@/lib/hooks/use-course-player";
import {
  useBatchDoubts,
  useBatchDoubt,
  useCreateDoubt,
  useReplyToDoubt,
  useBatchResources,
} from "@/lib/hooks/use-batches";
import { getApiError } from "@/lib/api/errors";

function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

interface NotesPanelProps {
  batchId: string;
  lessonId: string;
}

export function NotesPanel({ batchId, lessonId }: NotesPanelProps) {
  const { data: note, isLoading } = useLessonNote(batchId, lessonId);
  const upsert = useUpsertLessonNote(batchId, lessonId);
  const del = useDeleteLessonNote(batchId, lessonId);
  const [draft, setDraft] = useState<string | null>(null);
  const currentBody = note?.body ?? "";
  const editing = draft !== null;

  const handleSave = async () => {
    if (draft === null) return;
    try {
      await upsert.mutateAsync(draft);
      setDraft(null);
      toast.success("Note saved");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  const handleDelete = async () => {
    try {
      await del.mutateAsync();
      setDraft(null);
      toast.success("Note deleted");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold">My Note</h3>
          {currentBody && !editing && (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => setDraft(currentBody)}
                aria-label="Edit note"
              >
                <PenLine className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-destructive/60 hover:text-destructive"
                onClick={handleDelete}
                disabled={del.isPending}
                aria-label="Delete note"
              >
                {del.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {editing ? (
          <div className="space-y-3">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your thoughts about this lesson..."
              className="min-h-[180px] resize-none text-sm"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={upsert.isPending || draft.trim() === ""}
                className="flex-1 gap-1.5"
              >
                {upsert.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <PenLine className="size-3.5" />
                )}
                Save note
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDraft(null)}
                disabled={upsert.isPending}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : currentBody ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
            {currentBody}
          </p>
        ) : (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <PenLine className="size-8 text-muted-foreground/40" />
            <div>
              <p className="text-sm font-medium text-foreground/60">
                No note yet
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Capture key points while you learn.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDraft("")}
              className="gap-1.5 text-xs"
            >
              <PenLine className="size-3.5" />
              Add note
            </Button>
          </div>
        )}
      </div>

      {!editing && !currentBody && null}
    </div>
  );
}

interface DoubtThreadProps {
  batchId: string;
  doubtId: string;
  onBack: () => void;
}

function DoubtThread({ batchId, doubtId, onBack }: DoubtThreadProps) {
  const { data: doubt, isLoading } = useBatchDoubt(batchId, doubtId);
  const reply = useReplyToDoubt(batchId, doubtId);
  const [body, setBody] = useState("");

  const handleReply = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    try {
      await reply.mutateAsync(trimmed);
      setBody("");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((n) => (
          <Skeleton key={n} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (!doubt) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="mb-2 h-7 gap-1 text-xs text-muted-foreground"
        >
          ← Back
        </Button>
        <h4 className="font-display text-sm font-semibold line-clamp-2">
          {doubt.title}
        </h4>
        <Badge
          variant={
            doubt.status === "ANSWERED"
              ? "default"
              : doubt.status === "OPEN"
                ? "secondary"
                : "outline"
          }
          className="mt-1 text-[10px]"
        >
          {doubt.status}
        </Badge>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">
            {[doubt.author.firstName, doubt.author.lastName]
              .filter(Boolean)
              .join(" ") || "Student"}{" "}
            · {formatTimeAgo(doubt.createdAt)}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed">{doubt.body}</p>
        </div>

        {doubt.replies.map((r) => (
          <div
            key={r.replyId}
            className={cn(
              "rounded-lg p-3",
              r.isOfficial
                ? "border border-primary/20 bg-primary/5"
                : "bg-muted/30",
            )}
          >
            <div className="flex items-center gap-1.5">
              <p className="text-xs text-muted-foreground">
                {[r.author.firstName, r.author.lastName]
                  .filter(Boolean)
                  .join(" ") || "Student"}
              </p>
              {r.isOfficial && (
                <Badge variant="default" className="h-3.5 text-[9px]">
                  Official
                </Badge>
              )}
              <span className="text-xs text-muted-foreground/50">
                · {formatTimeAgo(r.createdAt)}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed">{r.body}</p>
          </div>
        ))}
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <div className="flex gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a reply..."
            className="min-h-[60px] resize-none text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleReply();
              }
            }}
          />
          <Button
            size="icon"
            disabled={!body.trim() || reply.isPending}
            onClick={handleReply}
            className="shrink-0 self-end"
            aria-label="Send reply"
          >
            {reply.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function cn(...args: (string | boolean | undefined | null)[]): string {
  return args.filter(Boolean).join(" ");
}

interface QAPanelProps {
  batchId: string;
}

export function QAPanel({ batchId }: QAPanelProps) {
  const { data: doubts = [], isLoading } = useBatchDoubts(batchId, {}, true);
  const createDoubt = useCreateDoubt(batchId);
  const [openDoubtId, setOpenDoubtId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const handleCreate = async () => {
    const t = title.trim();
    const b = body.trim();
    if (!t || !b) return;
    try {
      await createDoubt.mutateAsync({ title: t, body: b });
      setTitle("");
      setBody("");
      setComposing(false);
      toast.success("Question posted");
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  };

  if (openDoubtId) {
    return (
      <DoubtThread
        batchId={batchId}
        doubtId={openDoubtId}
        onBack={() => setOpenDoubtId(null)}
      />
    );
  }

  if (composing) {
    return (
      <div className="flex h-full flex-col">
        <div className="shrink-0 border-b border-border px-4 py-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setComposing(false)}
            className="mb-2 h-7 gap-1 text-xs text-muted-foreground"
          >
            ← Back
          </Button>
          <h3 className="font-display text-sm font-semibold">Ask a question</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">
                Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarise your question..."
                className="text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">
                Details
              </label>
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Describe your question in detail..."
                className="min-h-[140px] resize-none text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleCreate}
                disabled={!title.trim() || !body.trim() || createDoubt.isPending}
                className="flex-1 gap-1.5"
              >
                {createDoubt.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                Post question
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setComposing(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold">Q&amp;A</h3>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setComposing(true)}
            className="gap-1.5 text-xs"
          >
            <MessageSquarePlus className="size-3.5" />
            Ask
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-16 w-full" />
            ))}
          </div>
        ) : doubts.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <MessageCircle className="size-8 text-muted-foreground/40" />
            <div>
              <p className="text-sm font-medium text-foreground/60">
                No questions yet
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Be the first to ask.
              </p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {doubts.map((d) => (
              <li key={d.doubtId}>
                <button
                  type="button"
                  className="w-full px-4 py-3 text-left transition-colors hover:bg-muted/50"
                  onClick={() => setOpenDoubtId(d.doubtId)}
                >
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium line-clamp-2">
                        {d.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                        {d.body}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge
                          variant={
                            d.status === "ANSWERED"
                              ? "default"
                              : d.status === "OPEN"
                                ? "secondary"
                                : "outline"
                          }
                          className="text-[9px]"
                        >
                          {d.status}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {d.replyCount} repl
                          {d.replyCount === 1 ? "y" : "ies"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          · {formatTimeAgo(d.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

interface ResourcesPanelProps {
  batchId: string;
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ResourcesPanel({ batchId }: ResourcesPanelProps) {
  const { data: resources = [], isLoading } = useBatchResources(batchId, {}, true);

  const grouped = resources.reduce<Record<string, typeof resources>>(
    (acc, r) => {
      const key = r.type;
      const existing = acc[key];
      if (existing) {
        existing.push(r);
      } else {
        acc[key] = [r];
      }
      return acc;
    },
    {},
  );

  const TYPE_LABELS: Record<string, string> = {
    DPP: "Daily Practice Problems",
    NOTES: "Notes",
    REFERENCE: "Reference Material",
  };

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <h3 className="font-display text-sm font-semibold">Resources</h3>
        <p className="text-xs text-muted-foreground">Downloadable course materials</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Download className="size-8 text-muted-foreground/40" />
            <div>
              <p className="text-sm font-medium text-foreground/60">
                No resources yet
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your instructor will post materials here.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {Object.entries(grouped).map(([type, items]) => (
              <div key={type}>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {TYPE_LABELS[type] ?? type}
                </p>
                <ul className="space-y-2">
                  {items.map((resource) => (
                    <li key={resource.resourceId}>
                      <a
                        href={resource.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-muted/50"
                      >
                        <Download className="size-4 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium line-clamp-1">
                            {resource.title}
                          </p>
                          {(resource.fileSize !== null ||
                            resource.pageCount !== null) && (
                            <p className="text-xs text-muted-foreground">
                              {[
                                formatFileSize(resource.fileSize),
                                resource.pageCount !== null
                                  ? `${resource.pageCount} pages`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
