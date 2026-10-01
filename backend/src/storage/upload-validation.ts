import { BadRequestException } from "@nestjs/common";

const PDF_MAGIC = Buffer.from("%PDF-");
const EXE_MAGIC = Buffer.from("MZ");
const REJECTED = "This file type is not allowed";
const PDF_ONLY = "Only PDF files are allowed for documents";

const BLOCKED_EXTENSIONS = new Set([
  "exe",
  "dll",
  "bat",
  "cmd",
  "com",
  "scr",
  "msi",
  "ps1",
  "sh",
  "js",
  "mjs",
  "html",
  "htm",
  "svg",
  "php",
  "jar",
  "vbs",
  "apk",
]);

const IMAGES = new Set(["png", "jpg", "jpeg", "webp", "gif"]);
const ATTACHMENTS = new Set([
  ...IMAGES,
  "pdf",
  "txt",
  "csv",
  "json",
  "md",
  "zip",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "mp3",
  "wav",
  "mp4",
  "webm",
]);
const LESSONS = new Set([...IMAGES, "mp4", "webm", "mov", "m4v"]);

const ALLOWED_BY_TYPE: Record<string, Set<string>> = {
  documents: new Set(["pdf"]),
  "payment-proofs": new Set(["png", "jpg", "jpeg", "webp"]),
  misc: ATTACHMENTS,
  lesson: LESSONS,
  batch: IMAGES,
  profile: IMAGES,
  qr: IMAGES,
  thumbnails: IMAGES,
};

export function fileExtension(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot + 1).toLowerCase();
}

export function assertAllowedUploadName(type: string, fileName: string): string {
  const extension = fileExtension(fileName);
  const allowed = ALLOWED_BY_TYPE[type];
  if (!extension || !allowed || BLOCKED_EXTENSIONS.has(extension) || !allowed.has(extension)) {
    throw new BadRequestException(REJECTED);
  }
  return extension;
}

export function assertPdfUpload(
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): void {
  if (mimetype !== "application/pdf" || !originalname.toLowerCase().endsWith(".pdf")) {
    throw new BadRequestException(PDF_ONLY);
  }
  if (buffer.length < PDF_MAGIC.length || !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
    throw new BadRequestException(PDF_ONLY);
  }
  const tailStart = Math.max(0, buffer.length - 2048);
  const tail = buffer.subarray(tailStart).toString("latin1");
  if (!tail.includes("%%EOF") || !buffer.includes(Buffer.from("startxref"))) {
    throw new BadRequestException(PDF_ONLY);
  }
}

function looksExecutable(buffer: Buffer): boolean {
  return buffer.length >= EXE_MAGIC.length && buffer.subarray(0, EXE_MAGIC.length).equals(EXE_MAGIC);
}

export function assertUploadedBytes(
  key: string,
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): void {
  const keyExtension = fileExtension(key);
  const nameExtension = fileExtension(originalname);
  if (
    BLOCKED_EXTENSIONS.has(keyExtension) ||
    BLOCKED_EXTENSIONS.has(nameExtension) ||
    looksExecutable(buffer)
  ) {
    throw new BadRequestException(REJECTED);
  }

  const pdfKey = key.startsWith("documents/") || keyExtension === "pdf";
  if (pdfKey) {
    assertPdfUpload(mimetype, originalname.endsWith(".pdf") ? originalname : `${originalname}.pdf`, buffer);
  }
}
