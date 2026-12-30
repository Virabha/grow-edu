import { BadRequestException } from "@nestjs/common";
import {
  assertPdfUpload,
  assertImageUpload,
  assertAttachmentUpload,
  assertNoExecutableContent,
  assertKeyExtensionAllowed,
  assertUploadKeyAllowed,
  resolveFilesUpload,
} from "./upload-validation";

const MINIMAL_PDF = Buffer.from(
  "%PDF-1.4\n" +
    "1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n" +
    "2 0 obj\n<</Type /Pages /Kids [3 0 R] /Count 1>>\nendobj\n" +
    "3 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]>>\nendobj\n" +
    "xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n" +
    "0000000056 00000 n \n0000000111 00000 n \n" +
    "trailer\n<</Size 4 /Root 1 0 R>>\nstartxref\n188\n%%EOF\n",
);

const FAKE_HEADER_PDF = Buffer.concat([
  Buffer.from("%PDF-1.4\n"),
  Buffer.alloc(2 * 1024 * 1024, "x".charCodeAt(0)),
]);

const TXT_CONTENT = Buffer.from("hello world");

const MZ_CONTENT = Buffer.concat([
  Buffer.from([0x4d, 0x5a]),
  Buffer.alloc(10, 0x00),
]);

const ELF_CONTENT = Buffer.concat([
  Buffer.from([0x7f, 0x45, 0x4c, 0x46]),
  Buffer.alloc(10, 0x00),
]);

const PNG_CONTENT = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(8, 0x00),
]);

const JPEG_CONTENT = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(8, 0x00),
]);

const MP4_CONTENT = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from("ftypisom"),
  Buffer.alloc(8, 0x00),
]);

const WEBM_CONTENT = Buffer.concat([
  Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
  Buffer.alloc(12, 0x00),
]);

describe("assertPdfUpload", () => {
  it("accepts a valid PDF with correct MIME, extension, and magic bytes", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "document.pdf", MINIMAL_PDF),
    ).not.toThrow();
  });

  it("rejects text/plain MIME even with .pdf extension and magic bytes", () => {
    expect(() =>
      assertPdfUpload("text/plain", "document.pdf", MINIMAL_PDF),
    ).toThrow(BadRequestException);
  });

  it("rejects non-.pdf extension even with application/pdf MIME and magic bytes", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "document.txt", MINIMAL_PDF),
    ).toThrow(BadRequestException);
  });

  it("rejects a .txt file renamed to .pdf with application/pdf MIME but no %PDF- magic", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "renamed.pdf", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects an empty buffer", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "empty.pdf", Buffer.alloc(0)),
    ).toThrow(BadRequestException);
  });

  it("rejects application/octet-stream MIME even with .pdf extension and magic bytes", () => {
    expect(() =>
      assertPdfUpload("application/octet-stream", "document.pdf", MINIMAL_PDF),
    ).toThrow(BadRequestException);
  });

  it("includes the error message 'Only PDF files are allowed for documents'", () => {
    try {
      assertPdfUpload("text/plain", "file.txt", TXT_CONTENT);
      fail("Expected BadRequestException");
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      expect((err as BadRequestException).message).toBe(
        "Only PDF files are allowed for documents",
      );
    }
  });

  it("rejects a fake-header PDF that starts with %PDF-1.4 but has no structure", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "fake.pdf", FAKE_HEADER_PDF),
    ).toThrow(BadRequestException);
  });

  it("rejects a buffer that has header and EOF but no startxref or objects", () => {
    const noStructure = Buffer.from(
      "%PDF-1.4\nhello world garbage garbage\n%%EOF\n",
    );
    expect(() =>
      assertPdfUpload("application/pdf", "no-structure.pdf", noStructure),
    ).toThrow(BadRequestException);
  });
});

describe("assertNoExecutableContent", () => {
  it("rejects MZ (Windows PE) magic bytes", () => {
    expect(() => assertNoExecutableContent(MZ_CONTENT)).toThrow(
      BadRequestException,
    );
  });

  it("rejects ELF magic bytes", () => {
    expect(() => assertNoExecutableContent(ELF_CONTENT)).toThrow(
      BadRequestException,
    );
  });

  it("accepts a plain text buffer", () => {
    expect(() => assertNoExecutableContent(TXT_CONTENT)).not.toThrow();
  });

  it("accepts a PDF buffer", () => {
    expect(() => assertNoExecutableContent(MINIMAL_PDF)).not.toThrow();
  });

  it("accepts a PNG buffer", () => {
    expect(() => assertNoExecutableContent(PNG_CONTENT)).not.toThrow();
  });
});

describe("assertImageUpload", () => {
  it("accepts a JPEG with correct MIME and extension", () => {
    expect(() =>
      assertImageUpload("image/jpeg", "photo.jpg"),
    ).not.toThrow();
  });

  it("accepts a PNG with correct MIME and extension", () => {
    expect(() =>
      assertImageUpload("image/png", "photo.png"),
    ).not.toThrow();
  });

  it("accepts a WebP with correct MIME and extension", () => {
    expect(() =>
      assertImageUpload("image/webp", "photo.webp"),
    ).not.toThrow();
  });

  it("rejects an .exe extension", () => {
    expect(() =>
      assertImageUpload("application/octet-stream", "malware.exe"),
    ).toThrow(BadRequestException);
  });

  it("rejects a .pdf extension", () => {
    expect(() =>
      assertImageUpload("application/pdf", "doc.pdf"),
    ).toThrow(BadRequestException);
  });

  it("rejects a .jpg extension with non-image MIME", () => {
    expect(() =>
      assertImageUpload("application/octet-stream", "photo.jpg"),
    ).toThrow(BadRequestException);
  });

  it("rejects a .docx extension", () => {
    expect(() =>
      assertImageUpload(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "doc.docx",
      ),
    ).toThrow(BadRequestException);
  });
});

describe("assertAttachmentUpload", () => {
  it("accepts a PDF attachment", () => {
    expect(() =>
      assertAttachmentUpload("application/pdf", "slides.pdf", MINIMAL_PDF),
    ).not.toThrow();
  });

  it("accepts a PNG image as attachment", () => {
    expect(() =>
      assertAttachmentUpload("image/png", "diagram.png", PNG_CONTENT),
    ).not.toThrow();
  });

  it("accepts a JPEG image as attachment", () => {
    expect(() =>
      assertAttachmentUpload("image/jpeg", "photo.jpg", JPEG_CONTENT),
    ).not.toThrow();
  });

  it("accepts a CSV attachment", () => {
    const csvBuffer = Buffer.from("col1,col2\nval1,val2\n");
    expect(() =>
      assertAttachmentUpload("text/csv", "data.csv", csvBuffer),
    ).not.toThrow();
  });

  it("accepts a ZIP attachment with application/zip MIME", () => {
    const zipMagic = Buffer.from([0x50, 0x4b, 0x03, 0x04, ...Buffer.alloc(8, 0)]);
    expect(() =>
      assertAttachmentUpload("application/zip", "files.zip", zipMagic),
    ).not.toThrow();
  });

  it("accepts a DOCX with application/octet-stream MIME (common browser behaviour)", () => {
    const zipMagic = Buffer.from([0x50, 0x4b, 0x03, 0x04, ...Buffer.alloc(8, 0)]);
    expect(() =>
      assertAttachmentUpload("application/octet-stream", "report.docx", zipMagic),
    ).not.toThrow();
  });

  it("rejects an .exe file", () => {
    expect(() =>
      assertAttachmentUpload("application/octet-stream", "malware.exe", MZ_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a .bat file", () => {
    expect(() =>
      assertAttachmentUpload("text/plain", "script.bat", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a .sh file", () => {
    expect(() =>
      assertAttachmentUpload("text/plain", "script.sh", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a .ps1 file", () => {
    expect(() =>
      assertAttachmentUpload("text/plain", "script.ps1", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects MZ magic bytes even with a safe extension", () => {
    expect(() =>
      assertAttachmentUpload("application/octet-stream", "data.zip", MZ_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects ELF magic bytes", () => {
    expect(() =>
      assertAttachmentUpload("application/octet-stream", "data.csv", ELF_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a JavaScript MIME type", () => {
    expect(() =>
      assertAttachmentUpload("application/javascript", "script.js", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a .txt file (not in allowlist)", () => {
    expect(() =>
      assertAttachmentUpload("text/plain", "readme.txt", TXT_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a fake-header PDF attachment", () => {
    expect(() =>
      assertAttachmentUpload("application/pdf", "fake.pdf", FAKE_HEADER_PDF),
    ).toThrow(BadRequestException);
  });
});

describe("assertKeyExtensionAllowed", () => {
  it("rejects .exe for any upload type", () => {
    expect(() =>
      assertKeyExtensionAllowed("malware.exe", "misc"),
    ).toThrow(BadRequestException);
  });

  it("rejects .bat for misc type", () => {
    expect(() =>
      assertKeyExtensionAllowed("script.bat", "misc"),
    ).toThrow(BadRequestException);
  });

  it("rejects .pdf for misc type (images only)", () => {
    expect(() =>
      assertKeyExtensionAllowed("document.pdf", "misc"),
    ).toThrow(BadRequestException);
  });

  it("accepts .jpg for misc type", () => {
    expect(() =>
      assertKeyExtensionAllowed("photo.jpg", "misc"),
    ).not.toThrow();
  });

  it("accepts .png for misc type", () => {
    expect(() =>
      assertKeyExtensionAllowed("photo.png", "misc"),
    ).not.toThrow();
  });

  it("accepts .pdf for attachments type", () => {
    expect(() =>
      assertKeyExtensionAllowed("slides.pdf", "attachments"),
    ).not.toThrow();
  });

  it("accepts .docx for attachments type", () => {
    expect(() =>
      assertKeyExtensionAllowed("report.docx", "attachments"),
    ).not.toThrow();
  });

  it("rejects .exe for attachments type", () => {
    expect(() =>
      assertKeyExtensionAllowed("malware.exe", "attachments"),
    ).toThrow(BadRequestException);
  });

  it("rejects .txt for attachments type (not in allowlist)", () => {
    expect(() =>
      assertKeyExtensionAllowed("readme.txt", "attachments"),
    ).toThrow(BadRequestException);
  });

  it("rejects .jpg for documents type", () => {
    expect(() =>
      assertKeyExtensionAllowed("image.jpg", "documents"),
    ).toThrow(BadRequestException);
  });

  it("accepts .jpg for batch type", () => {
    expect(() =>
      assertKeyExtensionAllowed("thumbnail.jpg", "batch"),
    ).not.toThrow();
  });
});

describe("assertUploadKeyAllowed", () => {
  const uid = "0069b09e-fe0a-40d8-b52d-a081fb430379";

  it("accepts an image key matching the uploaded file", () => {
    expect(assertUploadKeyAllowed(`images/misc/${uid}/1-a.jpg`, "photo.jpeg", "image/jpeg")).toBe("jpg");
  });

  it("rejects an html key under an allowed prefix", () => {
    expect(() =>
      assertUploadKeyAllowed(`payment-proofs/${uid}/x.html`, "x.html", "text/html"),
    ).toThrow(BadRequestException);
  });

  it("rejects an unknown key prefix", () => {
    expect(() =>
      assertUploadKeyAllowed(`anything/${uid}/x.png`, "x.png", "image/png"),
    ).toThrow(BadRequestException);
  });

  it("rejects a key whose extension differs from the uploaded file", () => {
    expect(() =>
      assertUploadKeyAllowed(`images/misc/${uid}/x.png`, "x.svg", "image/svg+xml"),
    ).toThrow(BadRequestException);
  });

  it("rejects path traversal in the key", () => {
    expect(() =>
      assertUploadKeyAllowed(`images/../${uid}/x.png`, "x.png", "image/png"),
    ).toThrow(BadRequestException);
  });

  it("requires an audio or video mimetype under videos/", () => {
    expect(assertUploadKeyAllowed(`videos/${uid}/b/l/1-a.mp3`, "a.mp3", "audio/mpeg")).toBe("mp3");
    expect(() =>
      assertUploadKeyAllowed(`videos/${uid}/b/l/1-a.mp4`, "a.mp4", "text/html"),
    ).toThrow(BadRequestException);
  });
});

describe("resolveFilesUpload", () => {
  it("derives extension and content type from the validated file name", () => {
    expect(resolveFilesUpload("cms", "image/png", "a.png", Buffer.from("x"))).toEqual({
      folder: "cms",
      extension: "png",
      contentType: "image/png",
    });
  });

  it("rejects an html upload declared as text/html", () => {
    expect(() =>
      resolveFilesUpload("cms", "text/html", "a.html", Buffer.from("<script>")),
    ).toThrow(BadRequestException);
  });

  it("rejects an unknown folder", () => {
    expect(() =>
      resolveFilesUpload("../secrets", "image/png", "a.png", Buffer.from("x")),
    ).toThrow(BadRequestException);
  });

  it("rejects non-image files in image-only folders", () => {
    expect(() =>
      resolveFilesUpload("profiles", "application/pdf", "a.pdf", MINIMAL_PDF),
    ).toThrow(BadRequestException);
  });

  it("accepts a real pdf in batch-resources and rejects a fake one", () => {
    expect(resolveFilesUpload("batch-resources", "application/pdf", "r.pdf", MINIMAL_PDF).contentType).toBe("application/pdf");
    expect(() =>
      resolveFilesUpload("batch-resources", "application/pdf", "r.pdf", FAKE_HEADER_PDF),
    ).toThrow(BadRequestException);
  });

  it("lets assignment submissions default folder take code files served as plain text", () => {
    expect(resolveFilesUpload(undefined, "text/x-python", "main.py", Buffer.from("print(1)"))).toEqual({
      folder: "batches",
      extension: "py",
      contentType: "text/plain",
    });
  });

  it("rejects executables in assignment submissions", () => {
    expect(() =>
      resolveFilesUpload(undefined, "application/octet-stream", "a.exe", Buffer.from("MZ")),
    ).toThrow(BadRequestException);
  });

  it("accepts valid mp4 and webm landing videos in cms-video", () => {
    expect(resolveFilesUpload("cms-video", "video/mp4", "hero.mp4", MP4_CONTENT)).toEqual({
      folder: "cms-video",
      extension: "mp4",
      contentType: "video/mp4",
    });
    expect(resolveFilesUpload("cms-video", "video/webm", "hero.webm", WEBM_CONTENT)).toEqual({
      folder: "cms-video",
      extension: "webm",
      contentType: "video/webm",
    });
  });

  it("rejects a landing video with the wrong mimetype", () => {
    expect(() =>
      resolveFilesUpload("cms-video", "video/webm", "hero.mp4", MP4_CONTENT),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveFilesUpload("cms-video", "application/octet-stream", "hero.webm", WEBM_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects a landing video with the wrong magic bytes", () => {
    expect(() =>
      resolveFilesUpload("cms-video", "video/mp4", "hero.mp4", WEBM_CONTENT),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveFilesUpload("cms-video", "video/webm", "hero.webm", MP4_CONTENT),
    ).toThrow(BadRequestException);
  });

  it("rejects an image in cms-video and a video in cms", () => {
    expect(() =>
      resolveFilesUpload("cms-video", "image/png", "a.png", PNG_CONTENT),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveFilesUpload("cms", "video/mp4", "hero.mp4", MP4_CONTENT),
    ).toThrow(BadRequestException);
  });
});
