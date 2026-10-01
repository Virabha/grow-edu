"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import type { PlateEditor } from "platejs/react";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  HelpCircle,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Paperclip,
  Quote,
  Strikethrough,
  Underline,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { uploadFile } from "@/lib/api/upload";
import { cn } from "@/lib/utils";

interface RichEditorToolbarProps {
  editor: PlateEditor;
  /** Uploads any file and returns its public URL. Named for its original use. */
  uploadImage?: (file: File) => Promise<string>;
  enableInlineQuestion?: boolean;
}

export function RichEditorToolbar({
  editor,
  uploadImage,
  enableInlineQuestion,
}: RichEditorToolbarProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const attachmentRef = useRef<HTMLInputElement | null>(null);

  function toggleMark(mark: string) {
    editor.tf.toggleMark(mark);
    editor.tf.focus();
  }

  function toggleBlock(type: string) {
    const wrap = type === "ul" || type === "ol";
    editor.tf.toggleBlock(type, wrap ? { wrap: true } : undefined);
    editor.tf.focus();
  }

  function insertLink() {
    const url = window.prompt("Link URL");
    if (!url) return;
    editor.tf.insertNodes({
      type: "a",
      url,
      children: [{ text: url }],
    });
    editor.tf.focus();
  }

  function insertInlineQuestion() {
    const qid = window.prompt("Question ID to embed");
    if (!qid) return;
    editor.tf.insertNodes({
      type: "inline_question",
      questionId: qid.trim(),
      children: [{ text: "" }],
    });
    editor.tf.focus();
  }

  async function pickImage(file: File) {
    if (!uploadImage) return;
    try {
      const url = await uploadImage(file);
      editor.tf.insertNodes({ type: "img", url, children: [{ text: "" }] });
    } catch {
      toast.error("That image could not be uploaded");
    }
  }

  async function pickVideo(file: File) {
    if (!uploadImage) return;
    try {
      const url = await uploadFile(file, "lesson");
      editor.tf.insertNodes({
        type: "video",
        url,
        title: file.name,
        children: [{ text: "" }],
      });
    } catch {
      toast.error("That video could not be uploaded");
    }
  }

  function embedVideo() {
    const url = window.prompt(
      "Video URL (YouTube, Vimeo, Bunny Stream, or a direct .mp4 link)",
    );
    if (!url?.trim()) return;
    editor.tf.insertNodes({
      type: "video",
      url: url.trim(),
      children: [{ text: "" }],
    });
    editor.tf.focus();
  }

  async function pickAttachment(file: File) {
    if (!uploadImage) return;
    try {
      const url = await uploadFile(file, "attachments");
      editor.tf.insertNodes({
        type: "file",
        url,
        name: file.name,
        size: file.size,
        children: [{ text: "" }],
      });
    } catch {
      toast.error("That file could not be uploaded");
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-border bg-muted/30 px-1.5 py-1">
      <ToolbarButton label="Bold" onClick={() => toggleMark("bold")}>
        <Bold className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Italic" onClick={() => toggleMark("italic")}>
        <Italic className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Underline" onClick={() => toggleMark("underline")}>
        <Underline className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Strikethrough"
        onClick={() => toggleMark("strikethrough")}
      >
        <Strikethrough className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Inline code" onClick={() => toggleMark("code")}>
        <Code className="size-3.5" />
      </ToolbarButton>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarButton label="Heading 1" onClick={() => toggleBlock("h1")}>
        <Heading1 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Heading 2" onClick={() => toggleBlock("h2")}>
        <Heading2 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Heading 3" onClick={() => toggleBlock("h3")}>
        <Heading3 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Quote" onClick={() => toggleBlock("blockquote")}>
        <Quote className="size-3.5" />
      </ToolbarButton>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarButton label="Bulleted list" onClick={() => toggleBlock("ul")}>
        <List className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton label="Numbered list" onClick={() => toggleBlock("ol")}>
        <ListOrdered className="size-3.5" />
      </ToolbarButton>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarButton label="Insert link" onClick={insertLink}>
        <LinkIcon className="size-3.5" />
      </ToolbarButton>
      {uploadImage && (
        <ToolbarButton
          label="Insert image"
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus className="size-3.5" />
        </ToolbarButton>
      )}
      <ToolbarButton
        label="Insert video (upload, or hold Shift to paste a link)"
        onClick={(event) => {
          if (event.shiftKey || !uploadImage) embedVideo();
          else videoRef.current?.click();
        }}
      >
        <Video className="size-3.5" />
      </ToolbarButton>
      {uploadImage && (
        <ToolbarButton
          label="Attach a file"
          onClick={() => attachmentRef.current?.click()}
        >
          <Paperclip className="size-3.5" />
        </ToolbarButton>
      )}

      {enableInlineQuestion && (
        <>
          <Separator orientation="vertical" className="mx-1 h-5" />
          <ToolbarButton
            label="Insert inline question"
            onClick={insertInlineQuestion}
          >
            <HelpCircle className="size-3.5" />
          </ToolbarButton>
        </>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pickImage(file);
          event.target.value = "";
        }}
      />
      <input
        ref={videoRef}
        type="file"
        accept=".mp4,.webm,.mov,.m4v"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pickVideo(file);
          event.target.value = "";
        }}
      />
      <input
        ref={attachmentRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.csv,.zip,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pickAttachment(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function ToolbarButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={label}
      className={cn("size-7", className)}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
