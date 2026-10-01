import { BadRequestException } from "@nestjs/common";

const PDF_ONLY = "Only PDF files are allowed for documents";
const REJECTED = "This file type is not allowed";

const BLOCKED_EXTENSIONS = new Set([
  "exe", "dll", "bat", "cmd", "com", "scr", "msi", "ps1", "sh",
  "js", "mjs", "html", "htm", "svg", "php", "jar", "vbs", "apk",
]);

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

const ATTACHMENT_EXTENSIONS = new Set([
  ...IMAGE_EXTENSIONS,
  "pdf", "csv", "zip", "doc", "docx", "ppt", "pptx", "xls", "xlsx",
]);

const IMAGE_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const ALLOWLIST_BY_TYPE: Record<string, Set<string>> = {
  misc: IMAGE_EXTENSIONS,
  attachments: ATTACHMENT_EXTENSIONS,
};

export function fileExtension(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot + 1).toLowerCase();
}

export function assertKeyExtensionAllowed(fileName: string, type: string): void {
  const extension = fileExtension(fileName);
  if (!extension || BLOCKED_EXTENSIONS.has(extension)) {
    throw new BadRequestException(REJECTED);
  }
  const allow = ALLOWLIST_BY_TYPE[type];
  if (allow && !allow.has(extension)) {
    throw new BadRequestException(REJECTED);
  }
}

export function assertPdfUpload(
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): void {
  if (mimetype !== "application/pdf" || !originalname.toLowerCase().endsWith(".pdf")) {
    throw new BadRequestException(PDF_ONLY);
  }
  const magic = Buffer.from("%PDF-");
  if (buffer.length < magic.length || !buffer.subarray(0, magic.length).equals(magic)) {
    throw new BadRequestException(PDF_ONLY);
  }
  const tail = buffer.subarray(Math.max(0, buffer.length - 2048)).toString("latin1");
  const hasObject = buffer.includes(Buffer.from(" obj"));
  if (!tail.includes("%%EOF") || !buffer.includes(Buffer.from("startxref")) || !hasObject) {
    throw new BadRequestException(PDF_ONLY);
  }
}

export function assertNoExecutableContent(buffer: Buffer): void {
  const mz = buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a;
  const elf =
    buffer.length >= 4 &&
    buffer[0] === 0x7f &&
    buffer[1] === 0x45 &&
    buffer[2] === 0x4c &&
    buffer[3] === 0x46;
  if (mz || elf) throw new BadRequestException(REJECTED);
}

export function assertImageUpload(mimetype: string, originalname: string): void {
  const extension = fileExtension(originalname);
  const expected = IMAGE_MIME[extension];
  if (!expected || mimetype !== expected) {
    throw new BadRequestException(REJECTED);
  }
}

export function assertAttachmentUpload(
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): void {
  assertNoExecutableContent(buffer);
  const extension = fileExtension(originalname);
  if (!extension || BLOCKED_EXTENSIONS.has(extension) || !ATTACHMENT_EXTENSIONS.has(extension)) {
    throw new BadRequestException(REJECTED);
  }
  if (mimetype === "application/javascript" || mimetype === "text/javascript") {
    throw new BadRequestException(REJECTED);
  }
  if (extension === "pdf") {
    assertPdfUpload(mimetype, originalname, buffer);
    return;
  }
  if (IMAGE_EXTENSIONS.has(extension)) {
    assertImageUpload(mimetype, originalname);
    return;
  }
  if (
    extension === "csv" &&
    mimetype !== "text/csv" &&
    mimetype !== "text/plain" &&
    mimetype !== "application/vnd.ms-excel"
  ) {
    throw new BadRequestException(REJECTED);
  }
  if (extension === "zip" || extension === "docx" || extension === "xlsx" || extension === "pptx") {
    const zip = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
    if (!zip) throw new BadRequestException(REJECTED);
  }
}
