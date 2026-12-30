"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Monitor, Shrink, Smartphone, Tablet } from "lucide-react";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import { PaneCollapseButton } from "./studio-panes";
import type { CopyDraft } from "./section-meta";
import { sectionLabel } from "./section-meta";

const DEVICES = [
  { id: "mobile", label: "Mobile", width: 390, icon: Smartphone },
  { id: "tablet", label: "Tablet", width: 768, icon: Tablet },
  { id: "desktop", label: "Desktop", width: 1280, icon: Monitor },
] as const;

type DeviceId = (typeof DEVICES)[number]["id"];

const DESIGNS = [
  { id: "current", label: "Current" },
  { id: "new", label: "New design" },
] as const;

type DesignId = (typeof DESIGNS)[number]["id"];

const STYLE_LABEL: Record<string, string> = {
  portrait: "Large image cards",
  compact: "Compact cards",
  row: "List rows",
  tile: "Large category tiles",
  showcase: "One course carousel",
  split: "Live batches and recorded courses",
};

const PREVIEW_STORAGE = "landing-studio-preview";

function learnerOrigin() {
  return new URL(env.NEXT_PUBLIC_LEARNER_URL).origin;
}

function previewPath(sectionKey: string, design: DesignId) {
  if (sectionKey === "page-chrome") return "/about-us";
  return design === "new" ? "/preview/home" : "/";
}

function previewAnchor(sectionKey: string) {
  if (sectionKey === "footer") return "site-footer";
  if (sectionKey === "page-chrome") return "";
  return `home-${sectionKey}`;
}

export function SectionPreview({
  sectionKey,
  draft,
  dirty,
  refreshKey,
}: {
  sectionKey: string;
  draft: CopyDraft | null;
  dirty: boolean;
  refreshKey: number;
}) {
  const title = draft?.name.trim() || sectionLabel(sectionKey);
  const [deviceId, setDeviceId] = useState<DeviceId>("desktop");
  const [fit, setFit] = useState(true);
  const [designId, setDesignId] = useState<DesignId>("current");
  const [previewReady, setPreviewReady] = useState(false);
  const device = DEVICES.find((item) => item.id === deviceId) ?? DEVICES[2];
  const path = previewPath(sectionKey, designId);
  const anchor = previewAnchor(sectionKey);
  const origin = learnerOrigin();
  const src = `${origin}${path}?preview=${refreshKey}`;
  const live = anchor ? `${src}#${anchor}` : src;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREVIEW_STORAGE);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { device?: string; fit?: boolean; design?: string };
      if (DEVICES.some((item) => item.id === parsed.device)) {
        setDeviceId(parsed.device as DeviceId);
      }
      if (typeof parsed.fit === "boolean") setFit(parsed.fit);
      if (DESIGNS.some((item) => item.id === parsed.design)) {
        setDesignId(parsed.design as DesignId);
      }
    } catch {
      /* ignore a bad saved preference */
    } finally {
      setPreviewReady(true);
    }
  }, []);

  useEffect(() => {
    if (!previewReady) return;
    localStorage.setItem(PREVIEW_STORAGE, JSON.stringify({ device: deviceId, fit, design: designId }));
  }, [deviceId, fit, designId, previewReady]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-border bg-card">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium">Preview</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {title} · {device.width}px
          </p>
        </div>
        {sectionKey === "page-chrome" ? null : (
          <div className="flex items-center rounded-md border border-border p-0.5">
            {DESIGNS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === designId}
                onClick={() => setDesignId(item.id)}
                className={cn(
                  "h-7 rounded-[5px] px-2 text-[11px] font-medium text-muted-foreground",
                  item.id === designId && "bg-primary text-primary-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center rounded-md border border-border p-0.5">
          {DEVICES.map((item) => {
            const Icon = item.icon;
            const active = item.id === device.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                title={`${item.label} (${item.width}px)`}
                onClick={() => setDeviceId(item.id)}
                className={cn(
                  "grid size-7 place-items-center rounded-[5px] text-muted-foreground",
                  active && "bg-primary text-primary-foreground",
                )}
              >
                <Icon className="size-3.5" />
                <span className="sr-only">{item.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-pressed={fit}
          title={fit ? "Show actual size" : "Fit preview to the pane"}
          onClick={() => setFit((value) => !value)}
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {fit ? <Maximize2 className="size-3.5" /> : <Shrink className="size-3.5" />}
          <span className="sr-only">{fit ? "Actual size" : "Fit width"}</span>
        </button>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-medium",
            dirty ? "bg-amber-500/15 text-amber-800 dark:text-amber-200" : "bg-muted text-muted-foreground",
          )}
        >
          {dirty ? "Unsaved" : "Saved"}
        </span>
        <a
          href={live}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-medium text-primary hover:underline"
        >
          Open
        </a>
        <PaneCollapseButton label="Collapse preview" />
      </div>
      <DesignNotes sectionKey={sectionKey} draft={draft} />
      <Webview src={src} anchor={anchor} deviceWidth={device.width} fit={fit} refreshKey={refreshKey} />
    </div>
  );
}

function Webview({
  src,
  anchor,
  deviceWidth,
  fit,
  refreshKey,
}: {
  src: string;
  anchor: string;
  deviceWidth: number;
  fit: boolean;
  refreshKey: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const anchorRef = useRef(anchor);
  const [box, setBox] = useState({ width: 0, height: 0 });
  anchorRef.current = anchor;

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const measure = () => {
      if (node.clientWidth === 0 || node.clientHeight === 0) return;
      setBox({ width: node.clientWidth, height: node.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const scale = fit && box.width > 0 ? Math.min(1, box.width / deviceWidth) : 1;
  const frameHeight = scale > 0 ? box.height / scale : box.height;
  const visualWidth = deviceWidth * scale;

  useEffect(() => {
    if (!anchor) return;
    frame.current?.contentWindow?.postMessage(
      { type: "grotutor-preview", section: anchor },
      learnerOrigin(),
    );
  }, [anchor, refreshKey]);

  const frameStyle = {
    width: deviceWidth,
    height: fit ? frameHeight : box.height,
    maxWidth: "none",
    transform: fit ? `scale(${scale})` : undefined,
    transformOrigin: "top left" as const,
  };

  return (
    <div
      ref={host}
      className={cn("min-h-0 flex-1 bg-muted/40 scrollbar-hide", fit ? "relative overflow-hidden" : "overflow-auto")}
    >
      {box.height > 0 ? (
        <div
          className={cn(fit ? "absolute top-0 h-full overflow-hidden bg-background" : "h-full")}
          style={
            fit
              ? { width: visualWidth, left: "50%", transform: "translateX(-50%)" }
              : { width: deviceWidth, marginInline: "auto" }
          }
        >
          <iframe
            ref={frame}
            key={src}
            title="Landing page preview"
            src={anchor ? `${src}#${anchor}` : src}
            onLoad={() => {
              const section = anchorRef.current;
              if (!section) return;
              frame.current?.contentWindow?.postMessage(
                { type: "grotutor-preview", section },
                learnerOrigin(),
              );
            }}
            className={cn("border-0 bg-background", fit && "absolute top-0 left-0")}
            style={frameStyle}
          />
        </div>
      ) : null}
    </div>
  );
}

function DesignNotes({
  sectionKey,
  draft,
}: {
  sectionKey: string;
  draft: CopyDraft | null;
}) {
  if (!draft) return null;
  const notes: string[] = [];
  if (sectionKey === "courses") {
    notes.push(STYLE_LABEL[draft.cardStyle] ?? "Large image cards");
    notes.push(STYLE_LABEL[draft.layout] ?? "One course carousel");
    if (draft.featured.length === 0) notes.push("Shows published courses");
    else notes.push(`${draft.featured.length} selected`);
    if (draft.categoryIds.length > 0) notes.push(`${draft.categoryIds.length} category filters`);
  }
  if (sectionKey === "categories") {
    notes.push(STYLE_LABEL[draft.cardStyle] ?? "Large category tiles");
    notes.push(
      draft.categoryIds.length > 0
        ? `${draft.categoryIds.length} categories selected`
        : "All parent categories",
    );
  }
  if (notes.length === 0) return null;
  return (
    <ul className="flex shrink-0 flex-wrap gap-1 border-b border-border px-3 py-1.5">
      {notes.map((note) => (
        <li key={note} className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
          {note}
        </li>
      ))}
    </ul>
  );
}
