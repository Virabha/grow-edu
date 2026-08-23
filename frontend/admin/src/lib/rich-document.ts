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

export function isEmptyRichDocument(
  value: RichNode[] | null | undefined,
): boolean {
  if (!value || value.length === 0) return true;
  return richDocumentToPlainText(value).trim().length === 0;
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
