import { BadRequestException } from "@nestjs/common";
import { assertPdfUpload } from "./upload-validation";

const PDF_HEADER = Buffer.from("%PDF-1.4 fake content");
const TXT_CONTENT = Buffer.from("hello world");

describe("assertPdfUpload", () => {
  it("accepts a valid PDF with correct MIME, extension, and magic bytes", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "document.pdf", PDF_HEADER),
    ).not.toThrow();
  });

  it("rejects text/plain MIME even with .pdf extension and magic bytes", () => {
    expect(() =>
      assertPdfUpload("text/plain", "document.pdf", PDF_HEADER),
    ).toThrow(BadRequestException);
  });

  it("rejects non-.pdf extension even with application/pdf MIME and magic bytes", () => {
    expect(() =>
      assertPdfUpload("application/pdf", "document.txt", PDF_HEADER),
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
      assertPdfUpload("application/octet-stream", "document.pdf", PDF_HEADER),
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
});
