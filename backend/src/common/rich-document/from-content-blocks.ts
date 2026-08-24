import type { ContentBlock } from "../../database/schema/assessment";
import type { RichLessonBlock } from "../../database/schema/learning-content";
import {
  isRichDocument,
  isRichElement,
  isRichText,
  paragraph,
  type RichDocument,
  type RichElement,
  type RichNode,
} from "./rich-document";

export function contentBlocksToRichDocument(
  blocks: readonly RichLessonBlock[] | readonly ContentBlock[],
): RichDocument {
  if (isAuthoredRichDocument(blocks)) return [...blocks];

  const converted = blocks.map(blockToRichElement).filter(isPresent);
  return converted.length > 0 ? converted : [paragraph("")];
}

export function isAuthoredRichDocument(
  blocks: unknown,
): blocks is RichDocument {
  if (!Array.isArray(blocks) || blocks.length === 0) return false;
  if (!isRichDocument(blocks)) return false;
  return !blocks.some(
    (node) => isRichElement(node) && isLegacyType(node.type),
  );
}

export function richDocumentToSimpleBlocks(
  nodes: readonly RichNode[],
): ContentBlock[] {
  return richDocumentToContentBlocks(nodes)
    .map(toSimpleBlock)
    .filter(isPresent);
}

function toSimpleBlock(block: RichLessonBlock): ContentBlock | null {
  if (block.type === "TEXT") {
    return block.text.trim().length > 0 ? block : null;
  }
  if (block.type === "TABLE") {
    const lines = [block.headers, ...block.rows]
      .filter((row) => row.length > 0)
      .map((row) => row.join(" | "));
    return lines.length > 0 ? { type: "TEXT", text: lines.join("\n") } : null;
  }
  if (block.type === "QUESTION") return null;
  if (block.type === "IMAGE" && block.fileId.length === 0) return null;
  if (block.type === "CODE" && block.code.trim().length === 0) return null;
  return block;
}

export function richDocumentToContentBlocks(
  nodes: readonly RichNode[],
): RichLessonBlock[] {
  return nodes.map(richElementToBlock).filter(isPresent);
}

function blockToRichElement(block: unknown): RichElement | null {
  if (
    isRichElement(block) &&
    !isLegacyType(block.type) &&
    Array.isArray(block.children)
  ) {
    return block;
  }
  if (typeof block !== "object" || block === null) return null;

  const legacy = block as Record<string, unknown>;

  switch (legacy.type) {
    case "TEXT":
      return paragraph(asString(legacy.text));

    case "CODE": {
      const lines = asString(legacy.code).split("\n");
      return {
        type: "code_block",
        lang: asString(legacy.language),
        children: lines.map((line) => ({
          type: "code_line",
          children: [{ text: line }],
        })),
      };
    }

    case "MATH":
      return {
        type: "equation",
        texExpression: asString(legacy.latex),
        children: [{ text: "" }],
      };

    case "IMAGE": {
      const fileId = asString(legacy.fileId);
      return {
        type: "img",
        url: fileId,
        fileId,
        alt: typeof legacy.alt === "string" ? legacy.alt : "",
        children: [{ text: "" }],
      };
    }

    case "TABLE": {
      const headers = asStringArray(legacy.headers);
      const rows = Array.isArray(legacy.rows) ? legacy.rows : [];
      const children: RichElement[] = [];

      if (headers.length > 0) {
        children.push({
          type: "tr",
          children: headers.map((cell) => ({
            type: "th",
            header: true,
            children: [paragraph(cell)],
          })),
        });
      }

      for (const row of rows) {
        children.push({
          type: "tr",
          children: asStringArray(row).map((cell) => ({
            type: "td",
            children: [paragraph(cell)],
          })),
        });
      }

      return { type: "table", children };
    }

    case "QUESTION":
      return {
        type: "inline_question",
        questionId: asString(legacy.questionId),
        children: [{ text: "" }],
      };

    default:
      return null;
  }
}

function richElementToBlock(node: RichNode): RichLessonBlock | null {
  if (isRichText(node)) {
    return node.text.length > 0 ? { type: "TEXT", text: node.text } : null;
  }
  if (!isRichElement(node)) return null;

  switch (node.type) {
    case "code_block":
      return {
        type: "CODE",
        language: typeof node.lang === "string" ? node.lang : "",
        code: (node.children ?? [])
          .map((line) => flattenText([line]))
          .join("\n"),
      };

    case "equation":
    case "inline_equation":
      return {
        type: "MATH",
        latex: typeof node.texExpression === "string" ? node.texExpression : "",
      };

    case "img":
      return {
        type: "IMAGE",
        fileId:
          typeof node.fileId === "string"
            ? node.fileId
            : typeof node.url === "string"
              ? node.url
              : "",
        ...(typeof node.alt === "string" && node.alt.length > 0
          ? { alt: node.alt }
          : {}),
      };

    case "table": {
      const rows = (node.children ?? []).filter(isRichElement);
      const headerRow = rows.find((row) =>
        (row.children ?? []).some(
          (cell) => isRichElement(cell) && cell.type === "th",
        ),
      );
      const bodyRows = rows.filter((row) => row !== headerRow);

      return {
        type: "TABLE",
        headers: headerRow
          ? (headerRow.children ?? []).map((cell) => flattenText([cell]))
          : [],
        rows: bodyRows.map((row) =>
          (row.children ?? []).map((cell) => flattenText([cell])),
        ),
      };
    }

    case "inline_question":
      return {
        type: "QUESTION",
        questionId: typeof node.questionId === "string" ? node.questionId : "",
      };

    default: {
      const text = flattenText([node]);
      return text.length > 0 ? { type: "TEXT", text } : null;
    }
  }
}

function flattenText(nodes: readonly RichNode[]): string {
  let out = "";
  for (const node of nodes) {
    if (isRichText(node)) {
      out += node.text;
      continue;
    }
    if (isRichElement(node)) out += flattenText(node.children ?? []);
  }
  return out;
}

const LEGACY_TYPES = new Set([
  "TEXT",
  "CODE",
  "MATH",
  "IMAGE",
  "TABLE",
  "QUESTION",
]);

function isLegacyType(type: string): boolean {
  return LEGACY_TYPES.has(type);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(asString);
}

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}
