"use client";

import { Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatchResources } from "@/lib/hooks/use-batches";
import { cn } from "@/lib/utils";
import { playerCardClass, playerEmptyClass, playerEyebrowClass } from "../lib/player-ui";

interface ResourcesPanelProps {
  batchId: string;
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const TYPE_LABELS: Record<string, string> = {
  DPP: "Daily Practice Problems",
  NOTES: "Notes",
  REFERENCE: "Reference Material",
};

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

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3.5">
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className={playerEmptyClass}>
            <Download className="size-5 text-primary" />
            <p className="mt-2.5 font-display text-sm font-medium">No resources yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your instructor will post materials here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([type, items]) => (
              <div key={type}>
                <p className={cn(playerEyebrowClass, "mb-2")}>
                  {TYPE_LABELS[type] ?? type}
                </p>
                <ul className="space-y-2">
                  {items.map((resource) => (
                    <li key={resource.resourceId}>
                      <a
                        href={resource.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          playerCardClass,
                          "flex items-center gap-3 p-3 text-sm transition-colors hover:border-primary/45 hover:bg-muted/40",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-primary">
                          <Download className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium line-clamp-1">{resource.title}</p>
                          {(resource.fileSize !== null || resource.pageCount !== null) && (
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
