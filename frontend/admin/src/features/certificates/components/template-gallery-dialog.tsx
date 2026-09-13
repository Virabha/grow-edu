"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  useCertificatePresets,
  useCreateCertificateTemplate,
} from "../hooks/use-certificates";
import type { CertificatePreset } from "../types";
import { CertificatePreview } from "./certificate-preview";

const CATEGORIES = [
  "All",
  "University",
  "Professional",
  "Formal",
  "Modern",
  "Playful",
] as const;

export function TemplateGalleryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [chosen, setChosen] = useState<CertificatePreset | null>(null);
  const [name, setName] = useState("");

  const { data: presets, isLoading } = useCertificatePresets();
  const create = useCreateCertificateTemplate();

  const shown = useMemo(() => {
    const all = presets ?? [];
    return category === "All"
      ? all
      : all.filter((preset) => preset.category === category);
  }, [presets, category]);

  function pick(preset: CertificatePreset) {
    setChosen(preset);
    setName((current) => current || preset.name);
  }

  function useThis() {
    const trimmed = name.trim();
    if (!trimmed) return;
    create.mutate(
      {
        name: trimmed,
        presetKey: chosen?.key,
        description: chosen?.blurb,
      },
      {
        onSuccess: (template) => {
          onOpenChange(false);
          setChosen(null);
          setName("");
          router.push(`/admin/certificates/${template.designId}`);
        },
      },
    );
  }

  function startBlank() {
    const trimmed = name.trim() || "Untitled template";
    create.mutate(
      { name: trimmed, description: "Built from scratch" },
      {
        onSuccess: (template) => {
          onOpenChange(false);
          setChosen(null);
          setName("");
          router.push(`/admin/certificates/${template.designId}`);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[min(96vw,1080px)] max-w-none overflow-hidden p-0 sm:max-w-none">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle>Pick a template</DialogTitle>
          <DialogDescription>
            Choose a ready-made design to start from, then change anything you
            like. You can also start from a blank one.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 px-5 pt-3">
          <Tabs
            id="admin-certificate-templates"
            value={category}
            onValueChange={(v) => setCategory(v as typeof category)}
          >
            <TabsList className="h-8">
              {CATEGORIES.map((entry) => (
                <TabsTrigger key={entry} value={entry} className="text-xs">
                  {entry}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <ScrollArea className="h-[52vh] px-5 py-4">
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((key) => (
                <Skeleton key={key} className="h-52 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((preset) => {
                const selected = chosen?.key === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => pick(preset)}
                    className={cn(
                      "group overflow-hidden rounded-xl border-2 bg-card text-left transition-all hover:shadow-md",
                      selected
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <div className="relative border-b border-border bg-muted/30">
                      <CertificatePreview design={preset.design} />
                      {selected && (
                        <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">
                          {preset.name}
                        </p>
                        <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                          {preset.category}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {preset.blurb}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full space-y-1.5 sm:max-w-xs">
            <Label htmlFor="template-name">Name this template</Label>
            <Input
              id="template-name"
              value={name}
              placeholder="e.g. Ivy Collegiate — UPSC"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={startBlank}
              disabled={create.isLoading}
            >
              Start blank
            </Button>
            <Button
              onClick={useThis}
              disabled={!chosen || !name.trim() || create.isLoading}
            >
              {create.isLoading && (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              )}
              Use this template
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
