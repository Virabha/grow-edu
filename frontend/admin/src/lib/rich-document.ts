export const RICH_BLOCK_TYPES = [
  "p",
  "h1",
  "h2",
  "h3",
  "blockquote",
  "ul",
  "ol",
  "li",
  "lic",
  "code_block",
  "code_line",
  "table",
  "tr",
  "td",
  "th",
  "img",
  "equation",
] as const;

export const RICH_INLINE_TYPES = ["a", "inline_equation"] as const;

export type RichBlockType = (typeof RICH_BLOCK_TYPES)[number];
export type RichInlineType = (typeof RICH_INLINE_TYPES)[number];

export interface RichTextLeaf {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}

export interface RichElement {
  type: string;
  children: RichNode[];
  url?: string;
  lang?: string;
  texExpression?: string;
  caption?: RichNode[];
  [key: string]: unknown;
}

export type RichNode = RichTextLeaf | RichElement;

export type RichDocument = RichNode[];

export function isRichElement(node: RichNode): node is RichElement {
  return typeof node === "object" && node !== null && "type" in node;
}

export function isRichText(node: RichNode): node is RichTextLeaf {
  return typeof node === "object" && node !== null && "text" in node;
}

export const EMPTY_RICH_DOCUMENT: RichElement[] = [
  { type: "p", children: [{ text: "" }] },
];

function emptyParagraph(): RichElement {
  return { type: "p", children: [{ text: "" }] };
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeTextLeaf(node: Record<string, unknown>): RichTextLeaf {
  const text =
    typeof node.text === "string"
      ? node.text
      : node.text == null
        ? ""
        : String(node.text);
  const leaf: RichTextLeaf = { text };
  if (node.bold === true) leaf.bold = true;
  if (node.italic === true) leaf.italic = true;
  if (node.underline === true) leaf.underline = true;
  if (node.strikethrough === true) leaf.strikethrough = true;
  if (node.code === true) leaf.code = true;
  return leaf;
}

function normalizeChildren(raw: unknown): RichNode[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{ text: "" }];
  }

  const children: RichNode[] = [];
  for (const child of raw) {
    if (child == null) continue;

    // Nested empties / wrongly nested arrays inside children
    if (Array.isArray(child)) {
      if (child.length === 0) continue;
      for (const nested of normalizeRichDocument(child)) {
        if (isRichElement(nested) && nested.type === "p") {
          children.push(...nested.children);
        } else if (isRichText(nested)) {
          children.push(nested);
        } else {
          children.push(nested);
        }
      }
      continue;
    }

    if (typeof child === "string") {
      children.push({ text: child });
      continue;
    }

    const node = normalizeNode(child);
    if (node) children.push(node);
  }

  return children.length > 0 ? children : [{ text: "" }];
}

function normalizeNode(value: unknown): RichNode | null {
  if (value == null) return null;
  if (typeof value === "string") return { text: value };
  if (Array.isArray(value) || !isPlainObject(value)) return null;

  if ("text" in value) {
    return normalizeTextLeaf(value);
  }

  if (typeof value.type === "string") {
    const { children: _ignored, ...rest } = value;
    return {
      ...rest,
      type: value.type,
      children: normalizeChildren(value.children),
    } as RichElement;
  }

  // Object with children but no type → treat as a paragraph
  if ("children" in value) {
    return {
      type: "p",
      children: normalizeChildren(value.children),
    };
  }

  return null;
}

/**
 * Coerce unknown CMS / API payloads into a Slate/Plate Descendant[] document.
 * Handles null, "", [], [[]], nested empties, plain/HTML strings, and nodes
 * missing children or `text`.
 */
export function normalizeRichDocument(value: unknown): RichDocument {
  if (value == null || value === "") {
    return [emptyParagraph()];
  }

  if (typeof value === "string") {
    const text = value.includes("<") ? stripTags(value) : value;
    return [{ type: "p", children: [{ text }] }];
  }

  if (!Array.isArray(value)) {
    const node = normalizeNode(value);
    if (!node) return [emptyParagraph()];
    if (isRichText(node)) {
      return [{ type: "p", children: [node] }];
    }
    return [node];
  }

  if (value.length === 0) {
    return [emptyParagraph()];
  }

  const elements: RichElement[] = [];

  for (const item of value) {
    if (item == null) continue;

    // Top-level nested arrays: [[]], [[...nodes]], etc.
    if (Array.isArray(item)) {
      if (item.length === 0) continue;
      for (const nested of normalizeRichDocument(item)) {
        if (isRichElement(nested)) elements.push(nested);
        else if (isRichText(nested)) {
          elements.push({ type: "p", children: [nested] });
        }
      }
      continue;
    }

    const node = normalizeNode(item);
    if (!node) continue;
    if (isRichText(node)) {
      elements.push({ type: "p", children: [node] });
    } else {
      elements.push(node);
    }
  }

  return elements.length > 0 ? elements : [emptyParagraph()];
}

export function isEmptyRichDocument(
  value: RichNode[] | null | undefined,
): boolean {
  if (!value || value.length === 0) return true;
  const normalized = normalizeRichDocument(value);
  return richDocumentToPlainText(normalized).trim().length === 0;
}

export function richDocumentToPlainText(nodes: RichNode[]): string {
  const lines: string[] = [];

  const walk = (list: RichNode[], into: string[]): void => {
    for (const node of list) {
      if (isRichText(node)) {
        into.push(node.text);
        continue;
      }
      if (!isRichElement(node)) continue;

      if (node.type === "equation" || node.type === "inline_equation") {
        const tex = node.texExpression;
        if (typeof tex === "string") into.push(tex);
        continue;
      }
      if (node.type === "img") {
        continue;
      }

      const nested: string[] = [];
      walk(node.children ?? [], nested);
      const text = nested.join("");

      if (BLOCK_LEVEL.has(node.type)) {
        if (text.trim().length > 0) lines.push(text);
      } else {
        into.push(text);
      }
    }
  };

  const top: string[] = [];
  walk(nodes, top);
  if (top.join("").trim().length > 0) lines.push(top.join(""));

  return lines.join("\n\n").trim();
}

const BLOCK_LEVEL = new Set<string>([
  "p",
  "h1",
  "h2",
  "h3",
  "blockquote",
  "li",
  "lic",
  "code_line",
  "td",
  "th",
  "equation",
]);
