import * as PDFDocument from "pdfkit";
import * as QRCode from "qrcode";

import {
  CertificateDesign,
  CrestStyle,
  SealStyle,
  fillPlaceholders,
} from "./design";

export interface CertificateData {
  learnerName: string;
  courseTitle: string;
  completionDate: string;
  certificateId: string;
  grade: string;
  verifyUrl: string;
}

type Doc = PDFKit.PDFDocument;

const MARGIN = 34;

function fonts(design: CertificateDesign) {
  const serif = design.fontFamily === "SERIF";
  return {
    regular: serif ? "Times-Roman" : "Helvetica",
    bold: serif ? "Times-Bold" : "Helvetica-Bold",
    italic: serif ? "Times-Italic" : "Helvetica-Oblique",
  };
}

function values(data: CertificateData, design: CertificateDesign) {
  return {
    learner_name: data.learnerName,
    course_title: data.courseTitle,
    completion_date: data.completionDate,
    certificate_id: data.certificateId,
    institution_name: design.institution.name,
    grade: data.grade,
    verify_url: data.verifyUrl,
  };
}

function drawBorder(doc: Doc, design: CertificateDesign): void {
  const w = doc.page.width;
  const h = doc.page.height;
  const colour = design.border.colour;
  const width = Math.max(0.5, design.border.width);

  switch (design.border.style) {
    case "NONE":
      break;

    case "THIN_RULE":
      doc
        .lineWidth(width)
        .strokeColor(colour)
        .rect(MARGIN, MARGIN, w - MARGIN * 2, h - MARGIN * 2)
        .stroke();
      break;

    case "CLASSIC_DOUBLE":
      doc
        .lineWidth(width)
        .strokeColor(colour)
        .rect(MARGIN, MARGIN, w - MARGIN * 2, h - MARGIN * 2)
        .stroke();
      doc
        .lineWidth(Math.max(0.5, width / 3))
        .strokeColor(colour)
        .rect(MARGIN + 8, MARGIN + 8, w - (MARGIN + 8) * 2, h - (MARGIN + 8) * 2)
        .stroke();
      break;

    case "ORNATE_FRAME": {
      doc
        .lineWidth(width)
        .strokeColor(colour)
        .rect(MARGIN, MARGIN, w - MARGIN * 2, h - MARGIN * 2)
        .stroke();
      doc
        .lineWidth(0.6)
        .strokeColor(colour)
        .rect(MARGIN + 7, MARGIN + 7, w - (MARGIN + 7) * 2, h - (MARGIN + 7) * 2)
        .stroke();
      const inset = MARGIN + 7;
      const arm = 26;
      doc.lineWidth(width * 0.9).strokeColor(colour);
      const corners: [number, number, number, number][] = [
        [inset, inset, 1, 1],
        [w - inset, inset, -1, 1],
        [inset, h - inset, 1, -1],
        [w - inset, h - inset, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        doc
          .moveTo(x + dx * 4, y + dy * arm)
          .lineTo(x + dx * 4, y + dy * 4)
          .lineTo(x + dx * arm, y + dy * 4)
          .stroke();
        doc
          .circle(x + dx * 13, y + dy * 13, 3)
          .fillColor(colour)
          .fill();
      }
      break;
    }

    case "CORNER_RULES": {
      const arm = 54;
      doc.lineWidth(width * 1.6).strokeColor(colour);
      const corners: [number, number, number, number][] = [
        [MARGIN, MARGIN, 1, 1],
        [w - MARGIN, MARGIN, -1, 1],
        [MARGIN, h - MARGIN, 1, -1],
        [w - MARGIN, h - MARGIN, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        doc
          .moveTo(x, y + dy * arm)
          .lineTo(x, y)
          .lineTo(x + dx * arm, y)
          .stroke();
      }
      break;
    }

    case "RIBBON_HEADER": {
      doc.rect(0, 0, w, 54).fillColor(colour).fill();
      doc
        .rect(0, 54, w, 5)
        .fillColor(colour)
        .fillOpacity(0.45)
        .fill()
        .fillOpacity(1);
      doc
        .lineWidth(width)
        .strokeColor(colour)
        .rect(MARGIN, 74, w - MARGIN * 2, h - 74 - MARGIN)
        .stroke();
      break;
    }

    case "GUILLOCHE": {
      doc
        .lineWidth(width)
        .strokeColor(colour)
        .rect(MARGIN, MARGIN, w - MARGIN * 2, h - MARGIN * 2)
        .stroke();
      doc.save();
      doc
        .rect(MARGIN + 4, MARGIN + 4, w - (MARGIN + 4) * 2, h - (MARGIN + 4) * 2)
        .clip();
      doc.lineWidth(0.35).strokeColor(colour).strokeOpacity(0.5);
      const step = 9;
      for (let offset = -h; offset < w + h; offset += step) {
        doc.moveTo(offset, MARGIN).lineTo(offset + h, h - MARGIN).stroke();
      }
      doc.restore();
      doc.strokeOpacity(1);
      doc
        .lineWidth(1)
        .strokeColor(colour)
        .rect(MARGIN + 14, MARGIN + 14, w - (MARGIN + 14) * 2, h - (MARGIN + 14) * 2)
        .fillColor(design.palette.background)
        .fillOpacity(1)
        .fillAndStroke(design.palette.background, colour);
      break;
    }

    case "DECO_STEP": {
      doc.lineWidth(width).strokeColor(colour);
      for (const inset of [MARGIN, MARGIN + 6, MARGIN + 14]) {
        doc.rect(inset, inset, w - inset * 2, h - inset * 2).stroke();
      }
      const size = 20;
      doc.fillColor(colour);
      for (const [x, y] of [
        [MARGIN + 14, MARGIN + 14],
        [w - MARGIN - 14 - size, MARGIN + 14],
        [MARGIN + 14, h - MARGIN - 14 - size],
        [w - MARGIN - 14 - size, h - MARGIN - 14 - size],
      ]) {
        doc.rect(x, y, size, 4).fill();
        doc.rect(x, y, 4, size).fill();
      }
      break;
    }
  }
}

function drawCrest(
  doc: Doc,
  style: CrestStyle,
  cx: number,
  cy: number,
  colour: string,
  monogram: string,
): number {
  if (style === "NONE") return 0;
  const r = 17;
  doc.save().lineWidth(1.4).strokeColor(colour).fillColor(colour);

  switch (style) {
    case "SHIELD":
      doc
        .moveTo(cx - r, cy - r)
        .lineTo(cx + r, cy - r)
        .lineTo(cx + r, cy + 2)
        .quadraticCurveTo(cx + r, cy + r + 4, cx, cy + r + 8)
        .quadraticCurveTo(cx - r, cy + r + 4, cx - r, cy + 2)
        .closePath()
        .stroke();
      doc
        .moveTo(cx - r + 5, cy - 4)
        .lineTo(cx + r - 5, cy - 4)
        .stroke();
      break;

    case "LAUREL":
      doc.circle(cx, cy, r).stroke();
      for (let i = 0; i < 9; i += 1) {
        const a = Math.PI * 0.35 + (i / 9) * Math.PI * 1.3;
        doc
          .ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.2, 1.8)
          .fill();
        doc
          .ellipse(cx - Math.cos(a) * r, cy + Math.sin(a) * r, 3.2, 1.8)
          .fill();
      }
      break;

    case "COLUMN":
      doc.rect(cx - 12, cy - r, 24, 4).fill();
      doc.rect(cx - 12, cy + r - 4, 24, 4).fill();
      for (const dx of [-7, 0, 7]) {
        doc.rect(cx + dx - 1.4, cy - r + 5, 2.8, r * 2 - 10).fill();
      }
      break;

    case "OPEN_BOOK":
      doc
        .moveTo(cx - r, cy - 8)
        .quadraticCurveTo(cx, cy - 13, cx, cy - 6)
        .quadraticCurveTo(cx, cy - 13, cx + r, cy - 8)
        .lineTo(cx + r, cy + 9)
        .quadraticCurveTo(cx, cy + 4, cx, cy + 11)
        .quadraticCurveTo(cx, cy + 4, cx - r, cy + 9)
        .closePath()
        .stroke();
      break;

    case "TORCH":
      doc.rect(cx - 2.2, cy - 2, 4.4, r + 2).fill();
      doc.rect(cx - 7, cy + r, 14, 3.4).fill();
      doc
        .moveTo(cx, cy - r - 3)
        .quadraticCurveTo(cx + 8, cy - 8, cx, cy - 1)
        .quadraticCurveTo(cx - 8, cy - 8, cx, cy - r - 3)
        .closePath()
        .fill();
      break;

    case "MONOGRAM":
      doc.circle(cx, cy, r).stroke();
      doc
        .font("Helvetica-Bold")
        .fontSize(15)
        .fillColor(colour)
        .text(monogram.slice(0, 2).toUpperCase(), cx - r, cy - 6, {
          width: r * 2,
          align: "center",
        });
      break;
  }

  doc.restore();
  return r * 2 + 10;
}

function drawSeal(
  doc: Doc,
  design: CertificateDesign,
  cx: number,
  cy: number,
): void {
  const style: SealStyle = design.seal.style;
  if (style === "NONE") return;
  const accent = design.palette.accent;
  const r = 34;

  doc.save();

  switch (style) {
    case "GOLD_FOIL":
      doc.circle(cx, cy, r).fillColor(accent).fillOpacity(0.15).fill();
      doc.fillOpacity(1).lineWidth(2).strokeColor(accent).circle(cx, cy, r).stroke();
      doc.lineWidth(0.8).circle(cx, cy, r - 5).stroke();
      break;

    case "EMBOSSED_RING":
      doc.lineWidth(2).strokeColor(accent).circle(cx, cy, r).stroke();
      doc.lineWidth(0.7).circle(cx, cy, r - 6).stroke();
      doc.lineWidth(0.7).circle(cx, cy, r - 9).stroke();
      break;

    case "WAX_STAMP": {
      doc.fillColor(accent).fillOpacity(0.9);
      doc.moveTo(cx + r, cy);
      for (let i = 1; i <= 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const wobble = r + (i % 2 === 0 ? 3 : -3);
        doc.lineTo(cx + Math.cos(a) * wobble, cy + Math.sin(a) * wobble);
      }
      doc.closePath().fill().fillOpacity(1);
      break;
    }

    case "CREST_SHIELD":
      doc.lineWidth(1.8).strokeColor(accent);
      doc
        .moveTo(cx - r + 6, cy - r + 6)
        .lineTo(cx + r - 6, cy - r + 6)
        .lineTo(cx + r - 6, cy + 4)
        .quadraticCurveTo(cx + r - 6, cy + r, cx, cy + r + 4)
        .quadraticCurveTo(cx - r + 6, cy + r, cx - r + 6, cy + 4)
        .closePath()
        .stroke();
      break;

    case "STARBURST": {
      doc.fillColor(accent).fillOpacity(0.9);
      const points = 16;
      doc.moveTo(cx + r, cy);
      for (let i = 1; i <= points * 2; i += 1) {
        const a = (i / (points * 2)) * Math.PI * 2;
        const radius = i % 2 === 0 ? r : r - 8;
        doc.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      }
      doc.closePath().fill().fillOpacity(1);
      break;
    }
  }

  const label = design.seal.label.trim();
  const sublabel = design.seal.sublabel.trim();
  const inkOnSeal =
    style === "WAX_STAMP" || style === "STARBURST"
      ? design.palette.background
      : accent;

  if (label) {
    doc
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .fillColor(inkOnSeal)
      .text(label, cx - r, cy - (sublabel ? 8 : 4), {
        width: r * 2,
        align: "center",
      });
  }
  if (sublabel) {
    doc
      .font("Helvetica")
      .fontSize(6)
      .fillColor(inkOnSeal)
      .text(sublabel, cx - r, cy + 2, { width: r * 2, align: "center" });
  }

  doc.restore();
}

export async function renderCertificatePdf(
  design: CertificateDesign,
  data: CertificateData,
): Promise<Buffer> {
  const vars = values(data, design);
  const font = fonts(design);

  const qrDataUrl =
    design.showQrCode && data.verifyUrl
      ? await QRCode.toDataURL(data.verifyUrl, { margin: 0, width: 220 })
      : null;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: design.orientation === "PORTRAIT" ? "portrait" : "landscape",
      margin: MARGIN,
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;
    const inner = w - MARGIN * 2 - 40;
    const left = MARGIN + 20;

    doc.rect(0, 0, w, h).fillColor(design.palette.background).fill();
    drawBorder(doc, design);

    if (design.watermarkText.trim()) {
      doc.save();
      doc
        .rotate(-28, { origin: [w / 2, h / 2] })
        .font(font.bold)
        .fontSize(design.orientation === "PORTRAIT" ? 62 : 80)
        .fillColor(design.palette.accent)
        .fillOpacity(0.05)
        .text(design.watermarkText.toUpperCase(), 0, h / 2 - 40, {
          width: w,
          align: "center",
        });
      doc.fillOpacity(1).restore();
    }

    const ribbon = design.border.style === "RIBBON_HEADER";
    let y = ribbon ? 96 : MARGIN + 34;

    const crestHeight = drawCrest(
      doc,
      design.institution.crest,
      w / 2,
      y + 16,
      design.palette.accent,
      design.institution.name,
    );
    if (crestHeight > 0) y += crestHeight + 8;

    if (design.institution.name.trim()) {
      doc
        .font(font.bold)
        .fontSize(13)
        .fillColor(design.palette.ink)
        .text(design.institution.name.toUpperCase(), left, y, {
          width: inner,
          align: "center",
          characterSpacing: 2.2,
        });
      y = doc.y + 2;
    }
    if (design.institution.department.trim()) {
      doc
        .font(font.regular)
        .fontSize(9)
        .fillColor(design.palette.muted)
        .text(design.institution.department, left, y, {
          width: inner,
          align: "center",
          characterSpacing: 1,
        });
      y = doc.y + 4;
    }

    y += 10;
    doc
      .font(font.bold)
      .fontSize(design.orientation === "PORTRAIT" ? 24 : 30)
      .fillColor(design.palette.accent)
      .text(fillPlaceholders(design.preTitle, vars), left, y, {
        width: inner,
        align: "center",
      });
    y = doc.y + 6;

    doc
      .lineWidth(1)
      .strokeColor(design.palette.accent)
      .moveTo(w / 2 - 48, y)
      .lineTo(w / 2 + 48, y)
      .stroke();
    y += 16;

    if (design.recipientLabel.trim()) {
      doc
        .font(font.italic)
        .fontSize(11)
        .fillColor(design.palette.muted)
        .text(fillPlaceholders(design.recipientLabel, vars), left, y, {
          width: inner,
          align: "center",
        });
      y = doc.y + 8;
    }

    doc
      .font(font.bold)
      .fontSize(design.orientation === "PORTRAIT" ? 28 : 34)
      .fillColor(design.palette.ink)
      .text(data.learnerName, left, y, { width: inner, align: "center" });
    y = doc.y + 10;

    doc
      .font(font.regular)
      .fontSize(12)
      .fillColor(design.palette.ink)
      .text(fillPlaceholders(design.bodyText, vars), left + 30, y, {
        width: inner - 60,
        align: "center",
        lineGap: 3,
      });
    y = doc.y;

    const footerTop = h - MARGIN - (design.orientation === "PORTRAIT" ? 96 : 88);

    const sealCx =
      design.signatories.filter((s) => s.name.trim() || s.title.trim()).length >
      1
        ? w / 2
        : w - MARGIN - 78;
    drawSeal(doc, design, sealCx, footerTop + 22);

    const signatories = design.signatories.filter(
      (entry) => entry.name.trim() || entry.title.trim(),
    );
    if (signatories.length > 0) {
      const slotWidth = 168;
      const gap =
        signatories.length === 1
          ? 0
          : (w - MARGIN * 2 - 120 - slotWidth * signatories.length) /
            Math.max(1, signatories.length - 1);
      signatories.forEach((entry, index) => {
        const x =
          signatories.length === 1
            ? MARGIN + 30
            : MARGIN + 30 + index * (slotWidth + gap);
        doc
          .lineWidth(0.8)
          .strokeColor(design.palette.muted)
          .moveTo(x, footerTop + 26)
          .lineTo(x + slotWidth, footerTop + 26)
          .stroke();
        doc
          .font(font.bold)
          .fontSize(10)
          .fillColor(design.palette.ink)
          .text(entry.name || " ", x, footerTop + 31, {
            width: slotWidth,
            align: "center",
          });
        doc
          .font(font.regular)
          .fontSize(8)
          .fillColor(design.palette.muted)
          .text(entry.title, x, footerTop + 44, {
            width: slotWidth,
            align: "center",
          });
      });
    }

    const metaY = h - MARGIN - 30;
    if (design.showCertificateId) {
      doc
        .font(font.regular)
        .fontSize(7.5)
        .fillColor(design.palette.muted)
        .text(`Certificate No. ${data.certificateId}`, MARGIN + 20, metaY, {
          width: 240,
        });
    }
    if (design.showIssueDate) {
      doc
        .font(font.regular)
        .fontSize(7.5)
        .fillColor(design.palette.muted)
        .text(`Issued ${data.completionDate}`, MARGIN + 20, metaY + 10, {
          width: 240,
        });
    }
    if (design.verificationLine.trim()) {
      doc
        .font(font.regular)
        .fontSize(7)
        .fillColor(design.palette.muted)
        .text(
          fillPlaceholders(design.verificationLine, vars),
          w / 2 - 150,
          metaY + 5,
          { width: 300, align: "center" },
        );
    }

    if (qrDataUrl) {
      const size = 46;
      doc.image(
        Buffer.from(qrDataUrl.split(",")[1], "base64"),
        w - MARGIN - 20 - size,
        h - MARGIN - 12 - size,
        { width: size, height: size },
      );
    }

    doc.end();
  });
}
