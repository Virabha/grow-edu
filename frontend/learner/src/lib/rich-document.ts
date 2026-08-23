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

export function isEmptyRichDocument(
  value: RichNode[] | null | undefined,
): boolean {
  if (!value || value.length === 0) return true;
  return richDocumentToPlainText(value).trim().length === 0;
}

export function richDocumentToPlainText(nodes: RichNode[]): string {
  let out = "";
  const walk = (list: RichNode[]): void => {
    for (const node of list) {
      if (isRichText(node)) {
        out += node.text;
        continue;
      }
      if (!isRichElement(node)) continue;
      walk(node.children ?? []);
      out += " ";
    }
  };
  walk(nodes);
  return out.replace(/\s+/g, " ").trim();
}
