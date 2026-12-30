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

const LANDING_VIDEO_EXTENSIONS = new Set(["mp4", "webm"]);

const MEDIA_EXTENSIONS = new Set([
  "mp4", "webm", "mov", "m4v", "mp3", "wav", "m4a", "ogg", "aac",
]);

const SUBMISSION_EXTENSIONS = new Set([
  ...ATTACHMENT_EXTENSIONS,
  "txt", "md", "json", "py", "java", "c", "cpp", "ipynb", "sql",
]);

const ALLOWLIST_BY_TYPE: Record<string, Set<string>> = {
  misc: IMAGE_EXTENSIONS,
  attachments: ATTACHMENT_EXTENSIONS,
  documents: new Set(["pdf"]),
  "payment-proofs": new Set([...IMAGE_EXTENSIONS, "pdf"]),
  lesson: MEDIA_EXTENSIONS,
  batch: IMAGE_EXTENSIONS,
  profile: IMAGE_EXTENSIONS,
  qr: IMAGE_EXTENSIONS,
  thumbnails: IMAGE_EXTENSIONS,
};

const KEY_PREFIX_RULES: ReadonlyArray<readonly [string, Set<string>]> = [
  ["documents/", new Set(["pdf"])],
  ["attachments/", ATTACHMENT_EXTENSIONS],
  ["images/", IMAGE_EXTENSIONS],
  ["payment-proofs/", new Set([...IMAGE_EXTENSIONS, "pdf"])],
  ["videos/", MEDIA_EXTENSIONS],
];

const FILES_FOLDER_RULES: Record<string, Set<string>> = {
  "about-us": IMAGE_EXTENSIONS,
  banners: IMAGE_EXTENSIONS,
  blog: IMAGE_EXTENSIONS,
  categories: IMAGE_EXTENSIONS,
  cms: IMAGE_EXTENSIONS,
  "cms-video": LANDING_VIDEO_EXTENSIONS,
  courses: IMAGE_EXTENSIONS,
  misc: IMAGE_EXTENSIONS,
  profiles: IMAGE_EXTENSIONS,
  services: IMAGE_EXTENSIONS,
  "services/screenshots": IMAGE_EXTENSIONS,
  testimonials: IMAGE_EXTENSIONS,
  "batch-resources": ATTACHMENT_EXTENSIONS,
  documents: new Set(["pdf"]),
  batches: SUBMISSION_EXTENSIONS,
};

const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  ...IMAGE_MIME,
  pdf: "application/pdf",
  csv: "text/csv",
  zip: "application/zip",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  md: "text/plain",
  json: "text/plain",
  py: "text/plain",
  java: "text/plain",
  c: "text/plain",
  cpp: "text/plain",
  sql: "text/plain",
  ipynb: "text/plain",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  aac: "audio/aac",
};

function sameExtension(a: string, b: string): boolean {
  if (a === b) return true;
  const mimeA = IMAGE_MIME[a];
  return mimeA !== undefined && mimeA === IMAGE_MIME[b];
}

export function safeContentType(extension: string): string {
  return CONTENT_TYPE_BY_EXTENSION[extension] ?? "application/octet-stream";
}

export function assertUploadKeyAllowed(
  key: string,
  originalname: string,
  mimetype: string,
): string {
  if (key.includes("..") || key.includes("\\") || key.startsWith("/")) {
    throw new BadRequestException(REJECTED);
  }
  const rule = KEY_PREFIX_RULES.find(([prefix]) => key.startsWith(prefix));
  const keyExtension = fileExtension(key);
  if (!rule || !keyExtension || !rule[1].has(keyExtension)) {
    throw new BadRequestException(REJECTED);
  }
  if (!sameExtension(fileExtension(originalname), keyExtension)) {
    throw new BadRequestException(REJECTED);
  }
  if (rule[0] === "videos/" && !/^(audio|video)\//.test(mimetype)) {
    throw new BadRequestException(REJECTED);
  }
  return keyExtension;
}

export function resolveFilesUpload(
  folder: string | undefined,
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): { folder: string; extension: string; contentType: string } {
  const target = folder ?? "batches";
  const allowed = FILES_FOLDER_RULES[target];
  if (!allowed) {
    throw new BadRequestException(REJECTED);
  }
  assertNoExecutableContent(buffer);
  const extension = fileExtension(originalname);
  if (!extension || BLOCKED_EXTENSIONS.has(extension) || !allowed.has(extension)) {
    throw new BadRequestException(REJECTED);
  }
  if (extension === "pdf") {
    assertPdfUpload(mimetype, originalname, buffer);
  } else if (LANDING_VIDEO_EXTENSIONS.has(extension)) {
    assertLandingVideoUpload(mimetype, extension, buffer);
  } else if (IMAGE_EXTENSIONS.has(extension)) {
    assertImageUpload(mimetype, originalname);
  } else if (ATTACHMENT_EXTENSIONS.has(extension)) {
    assertAttachmentUpload(mimetype, originalname, buffer);
  }
  return { folder: target, extension, contentType: safeContentType(extension) };
}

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

function assertLandingVideoUpload(mimetype: string, extension: string, buffer: Buffer): void {
  const isMp4 = extension === "mp4";
  if (mimetype !== (isMp4 ? "video/mp4" : "video/webm")) {
    throw new BadRequestException(REJECTED);
  }
  const validMagic = isMp4
    ? buffer.length >= 8 && buffer.subarray(4, 8).toString("latin1") === "ftyp"
    : buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  if (!validMagic) throw new BadRequestException(REJECTED);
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
