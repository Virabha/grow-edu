"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "landing-studio-panes";
const COLLAPSED = 40;
const HANDLE = 8;

export const PANE_LIMITS = {
  sections: { min: 220, max: 400, def: 248 },
  editor: { min: 300, max: 640, def: 360 },
  preview: { min: 320, max: 2400 },
} as const;

type PaneId = "sections" | "editor" | "preview";

type Layout = {
  sections: number;
  editor: number;
  collapsed: Record<PaneId, boolean>;
};

const DEFAULT_LAYOUT: Layout = {
  sections: PANE_LIMITS.sections.def,
  editor: PANE_LIMITS.editor.def,
  collapsed: { sections: false, editor: false, preview: false },
};

const PANES: PaneId[] = ["sections", "editor", "preview"];

const PaneContext = createContext<{ collapse: () => void; allowed: boolean } | null>(null);

function othersOpen(collapsed: Record<PaneId, boolean>, id: PaneId) {
  return PANES.some((pane) => pane !== id && !collapsed[pane]);
}

export function PaneCollapseButton({ label }: { label: string }) {
  const pane = useContext(PaneContext);
  if (!pane?.allowed) return null;
  return (
    <button
      type="button"
      onClick={pane.collapse}
      aria-label={label}
      title={label}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <PanelLeftClose className="size-3.5" />
    </button>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function keptOpen(collapsed: Record<PaneId, boolean>) {
  if (PANES.some((pane) => !collapsed[pane])) return collapsed;
  return { ...collapsed, preview: false };
}

function loadLayout(): Layout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<Layout>;
    return {
      sections: clamp(
        Number(parsed.sections) || PANE_LIMITS.sections.def,
        PANE_LIMITS.sections.min,
        PANE_LIMITS.sections.max,
      ),
      editor: clamp(
        Number(parsed.editor) || PANE_LIMITS.editor.def,
        PANE_LIMITS.editor.min,
        PANE_LIMITS.editor.max,
      ),
      collapsed: keptOpen({
        sections: parsed.collapsed?.sections === true,
        editor: parsed.collapsed?.editor === true,
        preview: parsed.collapsed?.preview === true,
      }),
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function StudioPanes({
  sections,
  editor,
  preview,
}: {
  sections: ReactNode;
  editor: ReactNode;
  preview: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<Layout>(DEFAULT_LAYOUT);
  const [layout, setLayout] = useState<Layout>(DEFAULT_LAYOUT);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const saved = loadLayout();
    layoutRef.current = saved;
    setLayout(saved);
    setReady(true);
  }, []);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [layout, ready]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => setContainerWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function toggle(id: PaneId) {
    setLayout((current) => {
      const closing = !current.collapsed[id];
      if (closing && !othersOpen(current.collapsed, id)) return current;
      return {
        ...current,
        collapsed: { ...current.collapsed, [id]: closing },
      };
    });
  }

  function drag(kind: "sections" | "editor", event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const startX = event.clientX;
    const start = layoutRef.current;
    const widthAtStart = containerRef.current?.clientWidth ?? containerWidth;
    setDragging(true);

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      setLayout((current) => {
        const next: Layout = {
          sections: current.sections,
          editor: current.editor,
          collapsed: { ...current.collapsed },
        };
        if (kind === "sections") {
          const width = (start.collapsed.sections ? COLLAPSED : start.sections) + dx;
          if (width < PANE_LIMITS.sections.min - 36 && othersOpen(next.collapsed, "sections")) {
            next.collapsed.sections = true;
          } else {
            next.collapsed.sections = false;
            next.sections = clamp(width, PANE_LIMITS.sections.min, PANE_LIMITS.sections.max);
          }
        } else {
          const width = (start.collapsed.editor ? COLLAPSED : start.editor) + dx;
          if (width < PANE_LIMITS.editor.min - 36 && othersOpen(next.collapsed, "editor")) {
            next.collapsed.editor = true;
          } else {
            next.collapsed.editor = false;
            next.editor = clamp(width, PANE_LIMITS.editor.min, PANE_LIMITS.editor.max);
          }
          const sectionsUsed = next.collapsed.sections ? COLLAPSED : next.sections;
          const editorUsed = next.collapsed.editor ? COLLAPSED : next.editor;
          const previewSpace = widthAtStart - sectionsUsed - editorUsed - HANDLE * 2;
          if (
            widthAtStart > 0 &&
            !start.collapsed.preview &&
            dx > 0 &&
            previewSpace < PANE_LIMITS.preview.min - 24 &&
            othersOpen(next.collapsed, "preview")
          ) {
            next.collapsed.preview = true;
          }
          if (start.collapsed.preview && dx < -24) next.collapsed.preview = false;
        }
        return next;
      });
    };

    const stop = () => {
      setDragging(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  }

  function nudge(kind: "sections" | "editor", delta: number) {
    setLayout((current) => {
      const limits = PANE_LIMITS[kind];
      return {
        ...current,
        collapsed: { ...current.collapsed, [kind]: false },
        [kind]: clamp(current[kind] + delta, limits.min, limits.max),
      };
    });
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "landing-studio flex h-full min-h-0 w-full flex-1",
        dragging && "[&_iframe]:pointer-events-none",
      )}
    >
      <style>{`
        .landing-studio,
        .landing-studio * {
          scrollbar-width: none !important;
          scrollbar-color: transparent transparent !important;
        }
        .landing-studio::-webkit-scrollbar,
        .landing-studio *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
      `}</style>
      <Pane
        title="Page sections"
        width={layout.sections}
        collapsed={layout.collapsed.sections}
        allowCollapse={othersOpen(layout.collapsed, "sections")}
        onToggle={() => toggle("sections")}
        onCollapse={() => toggle("sections")}
      >
        {sections}
      </Pane>
      <Handle
        label="Resize page sections"
        min={PANE_LIMITS.sections.min}
        max={PANE_LIMITS.sections.max}
        value={layout.collapsed.sections ? COLLAPSED : layout.sections}
        onPointerDown={(event) => drag("sections", event)}
        onKey={(delta) => nudge("sections", delta)}
      />
      <Pane
        title="Editor"
        width={layout.editor}
        collapsed={layout.collapsed.editor}
        flexible={layout.collapsed.preview}
        allowCollapse={othersOpen(layout.collapsed, "editor")}
        onToggle={() => toggle("editor")}
        onCollapse={() => toggle("editor")}
      >
        {editor}
      </Pane>
      <Handle
        label="Resize editor and preview"
        min={PANE_LIMITS.editor.min}
        max={PANE_LIMITS.editor.max}
        value={layout.collapsed.editor ? COLLAPSED : layout.editor}
        onPointerDown={(event) => drag("editor", event)}
        onKey={(delta) => nudge("editor", delta)}
      />
      <Pane
        title="Preview"
        collapsed={layout.collapsed.preview}
        flexible
        minWidth={PANE_LIMITS.preview.min}
        maxWidth={PANE_LIMITS.preview.max}
        allowCollapse={othersOpen(layout.collapsed, "preview")}
        onToggle={() => toggle("preview")}
        onCollapse={() => toggle("preview")}
      >
        {preview}
      </Pane>
    </div>
  );
}

function Pane({
  title,
  width,
  collapsed,
  flexible,
  minWidth,
  maxWidth,
  allowCollapse,
  onToggle,
  onCollapse,
  children,
}: {
  title: string;
  width?: number;
  collapsed: boolean;
  flexible?: boolean;
  minWidth?: number;
  maxWidth?: number;
  allowCollapse: boolean;
  onToggle: () => void;
  onCollapse: () => void;
  children: ReactNode;
}) {
  return (
    <PaneContext.Provider value={{ collapse: onCollapse, allowed: allowCollapse }}>
      <div
        className={cn("flex h-full min-h-0", flexible && !collapsed && "min-w-0 flex-1")}
        style={
          collapsed
            ? { width: COLLAPSED, flex: "0 0 auto" }
            : flexible
              ? { minWidth, maxWidth, flex: "1 1 0" }
              : { width, flex: "0 0 auto" }
        }
      >
        <div className="flex h-full min-h-0 w-full flex-col">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggle}
              className="flex h-full w-full flex-col items-center gap-3 rounded-md border border-border bg-card py-3 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              aria-label={`Show ${title}`}
              title={`Show ${title}`}
            >
              <PanelLeftOpen className="size-4 shrink-0" />
              <span className="text-[11px] font-medium [writing-mode:vertical-rl]">{title}</span>
            </button>
          ) : null}
          <div className={cn("h-full min-h-0 min-w-0 flex-1", collapsed && "hidden")}>{children}</div>
        </div>
      </div>
    </PaneContext.Provider>
  );
}

function Handle({
  label,
  min,
  max,
  value,
  onPointerDown,
  onKey,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onKey: (delta: number) => void;
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") onKey(-16);
        if (event.key === "ArrowRight") onKey(16);
      }}
      className="group relative w-2 shrink-0 cursor-col-resize"
    >
      <div className="absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-border group-hover:w-0.5 group-hover:bg-primary group-focus-visible:bg-primary" />
    </div>
  );
}
