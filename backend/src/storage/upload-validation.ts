import { BadRequestException } from "@nestjs/common";

const PDF_MAGIC = Buffer.from("%PDF-");

export function assertPdfUpload(
  mimetype: string,
  originalname: string,
  buffer: Buffer,
): void {
  if (mimetype !== "application/pdf") {
    throw new BadRequestException("Only PDF files are allowed for documents");
  }
  if (!originalname.toLowerCase().endsWith(".pdf")) {
    throw new BadRequestException("Only PDF files are allowed for documents");
  }
  if (
    buffer.length < PDF_MAGIC.length ||
    !buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)
  ) {
    throw new BadRequestException("Only PDF files are allowed for documents");
  }
}
