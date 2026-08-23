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
  fileId?: string;
  alt?: string;
  lang?: string;
  texExpression?: string;
  questionId?: string;
  header?: boolean;
  [key: string]: unknown;
}

export type RichNode = RichTextLeaf | RichElement;

export type RichDocument = RichNode[];

export function isRichElement(node: unknown): node is RichElement {
  return (
    typeof node === "object" &&
    node !== null &&
    "type" in node &&
    typeof (node as { type: unknown }).type === "string"
  );
}

export function isRichText(node: unknown): node is RichTextLeaf {
  return (
    typeof node === "object" &&
    node !== null &&
    "text" in node &&
    typeof (node as { text: unknown }).text === "string"
  );
}

export function isRichDocument(value: unknown): value is RichDocument {
  return (
    Array.isArray(value) &&
    value.every((node) => isRichElement(node) || isRichText(node))
  );
}

export function paragraph(text: string): RichElement {
  return { type: "p", children: [{ text }] };
}

export const EMPTY_RICH_DOCUMENT: RichDocument = [paragraph("")];

const BLOCK_LEVEL = new Set([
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
        if (typeof node.texExpression === "string") {
          into.push(node.texExpression);
        }
        continue;
      }
      if (node.type === "img" || node.type === "inline_question") continue;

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

export function richDocumentQuestionIds(nodes: RichNode[]): string[] {
  const ids: string[] = [];

  const walk = (list: RichNode[]): void => {
    for (const node of list) {
      if (!isRichElement(node)) continue;
      if (node.type === "inline_question" && typeof node.questionId === "string") {
        ids.push(node.questionId);
      }
      walk(node.children ?? []);
    }
  };

  walk(nodes);
  return ids;
}
