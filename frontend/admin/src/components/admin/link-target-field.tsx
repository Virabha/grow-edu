"use client";

import { forwardRef, useEffect, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { categoriesApi } from "@/lib/api/services/categories";
import { batchesApi } from "@/features/batches/api/batches.api";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

const PAGES = [
  { label: "All batches", href: "/batches" },
  { label: "Course library", href: "/courses" },
  { label: "Coding tests", href: "/coding" },
  { label: "Instructors", href: "/instructors" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about-us" },
  { label: "Blog", href: "/blog" },
  { label: "Register", href: "/register" },
  { label: "Become a teacher", href: "/become-teacher" },
] as const;

type Mode = "pages" | "courses" | "categories";

type Choice = { label: string; href: string; detail?: string };

export function isLinkFieldKey(key: string) {
  return key === "href" || key.endsWith("Link") || key.endsWith("Href");
}

export function batchPublicHref(slug: string, deliveryMode?: string | null) {
  return deliveryMode === "RECORDED" ? `/courses/${slug}` : `/batches/${slug}`;
}

export const LinkTargetField = forwardRef<
  HTMLInputElement,
  {
    value: string;
    onChange: (href: string) => void;
    onBlur?: () => void;
    id?: string;
    name?: string;
    placeholder?: string;
  }
>(function LinkTargetField(
  { value, onChange, onBlur, id, name, placeholder = "/batches" },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("pages");
  const [query, setQuery] = useState("");
  const debounced = useDebounce(query, 250);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || mode === "pages") return;
    let cancelled = false;
    setLoading(true);
    const load =
      mode === "courses"
        ? batchesApi
            .getAll({ search: debounced || undefined, limit: 12, page: 1 })
            .then((res) =>
              res.data.map((batch) => ({
                label: batch.title,
                href: batchPublicHref(batch.slug, batch.deliveryMode),
                detail: batch.deliveryMode === "RECORDED" ? "Course" : "Batch",
              })),
            )
        : categoriesApi.getAll().then((rows) =>
            rows
              .filter((row) => !row.parentCategoryId)
              .filter((row) =>
                row.name.toLowerCase().includes(debounced.trim().toLowerCase()),
              )
              .slice(0, 12)
              .map((row) => ({
                label: row.name,
                href: `/batches?category=${row.categoryId}`,
                detail: "Category",
              })),
          );
    load
      .then((next) => {
        if (!cancelled) setChoices(next);
      })
      .catch(() => {
        if (!cancelled) setChoices([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, mode, debounced]);

  const pageChoices: Choice[] = PAGES.filter((page) =>
    page.label.toLowerCase().includes(query.trim().toLowerCase()),
  ).map((page) => ({ label: page.label, href: page.href }));
  const shown = mode === "pages" ? pageChoices : choices;

  function choose(href: string) {
    onChange(href);
    setOpen(false);
  }

  return (
    <div className="flex gap-1.5">
      <Input
        ref={ref}
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
        className="h-9"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 px-2">
            Choose
            <ChevronsUpDown className="ml-1 size-3.5 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-2">
          <div className="mb-2 flex gap-1">
            {(
              [
                ["pages", "Pages"],
                ["courses", "Courses"],
                ["categories", "Categories"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  mode === id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={mode === "pages" ? "Filter pages" : "Search"}
            className="mb-2 h-8"
          />
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {loading ? (
              <p className="px-2 py-3 text-xs text-muted-foreground">Loading…</p>
            ) : shown.length === 0 ? (
              <p className="px-2 py-3 text-xs text-muted-foreground">Nothing matches.</p>
            ) : (
              shown.map((choice) => (
                <button
                  key={choice.href + choice.label}
                  type="button"
                  onClick={() => choose(choice.href)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                >
                  <Check
                    className={cn(
                      "size-3.5 shrink-0",
                      value === choice.href ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{choice.label}</span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {choice.detail ? `${choice.detail} · ` : ""}
                      {choice.href}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
});
