"use client";

import Link from "next/link";
import { ArrowUpRight, Link2, Share2 } from "lucide-react";

import { SettingsPage } from "@/components/admin/settings-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useResourceList, type ResourceRow } from "@/lib/hooks/use-resource";

const FOOTER_MENUS = [
  { key: "footer-1", label: "Column 1" },
  { key: "footer-2", label: "Column 2" },
  { key: "footer-3", label: "Column 3" },
] as const;

export function FooterSection() {
  const menus = useResourceList("menu-items", { limit: 100 });
  const socials = useResourceList("social-links", { limit: 50 });
  const items = menus.data?.data ?? [];
  const links = socials.data?.data ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          Copy and switches
        </p>
        <SettingsPage group="footer" embedded />
      </div>
      <div className="space-y-3">
        <Card className="rounded-md">
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Footer columns</p>
                <p className="text-xs text-muted-foreground">
                  Links in the three footer columns on the public site.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8">
                <Link href="/admin/menu-builder">
                  Edit menus
                  <ArrowUpRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
            {FOOTER_MENUS.map((col) => {
              const rows = items
                .filter((i) => i.menu === col.key)
                .sort(
                  (a, b) =>
                    Number(a.displayOrder ?? 0) - Number(b.displayOrder ?? 0),
                );
              return (
                <div key={col.key} className="rounded-md border border-border p-2">
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                    {col.label}
                  </p>
                  {rows.length === 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">No links yet.</p>
                  ) : (
                    <ul className="mt-1 space-y-0.5">
                      {rows.map((row) => (
                        <li
                          key={String(row.id)}
                          className="flex items-center gap-2 text-sm"
                        >
                          <Link2 className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">{labelOf(row)}</span>
                          {row.isActive === false ? (
                            <span className="text-[11px] text-muted-foreground">hidden</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
        <Card className="rounded-md">
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Social links</p>
                <p className="text-xs text-muted-foreground">
                  Shown in the footer when social links are enabled.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8">
                <Link href="/admin/social-links">
                  Edit social
                  <ArrowUpRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
            {links.length === 0 ? (
              <p className="text-xs text-muted-foreground">No social profiles yet.</p>
            ) : (
              <ul className="space-y-1">
                {links.map((row) => (
                  <li key={String(row.id)} className="flex items-center gap-2 text-sm">
                    <Share2 className="size-3 shrink-0 text-muted-foreground" />
                    <span className="font-medium">{String(row.platform ?? "")}</span>
                    <span className="truncate text-muted-foreground">
                      {String(row.url ?? "")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function labelOf(row: ResourceRow) {
  return String(row.label ?? row.url ?? "Untitled");
}
