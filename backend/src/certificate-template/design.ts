export type Orientation = "LANDSCAPE" | "PORTRAIT";

export type FontFamily = "SERIF" | "SANS";

export type BorderStyle =
  | "NONE"
  | "THIN_RULE"
  | "CLASSIC_DOUBLE"
  | "ORNATE_FRAME"
  | "CORNER_RULES"
  | "RIBBON_HEADER"
  | "GUILLOCHE"
  | "DECO_STEP";

export type SealStyle =
  | "NONE"
  | "GOLD_FOIL"
  | "EMBOSSED_RING"
  | "WAX_STAMP"
  | "CREST_SHIELD"
  | "STARBURST";

export type CrestStyle =
  | "NONE"
  | "SHIELD"
  | "LAUREL"
  | "COLUMN"
  | "OPEN_BOOK"
  | "TORCH"
  | "MONOGRAM";

export interface Signatory {
  name: string;
  title: string;
  signatureUrl: string;
}

export interface CertificateDesign {
  orientation: Orientation;
  fontFamily: FontFamily;

  palette: {
    background: string;
    ink: string;
    accent: string;
    muted: string;
  };

  border: {
    style: BorderStyle;
    colour: string;
    width: number;
  };

  institution: {
    name: string;
    department: string;
    crest: CrestStyle;
    crestUrl: string;
  };

  preTitle: string;
  recipientLabel: string;
  bodyText: string;

  seal: {
    style: SealStyle;
    label: string;
    sublabel: string;
  };

  signatories: Signatory[];

  showCertificateId: boolean;
  showQrCode: boolean;
  showIssueDate: boolean;
  verificationLine: string;

  backgroundUrl: string;
  watermarkText: string;
}

export const PLACEHOLDERS = [
  "{{learner_name}}",
  "{{course_title}}",
  "{{completion_date}}",
  "{{certificate_id}}",
  "{{institution_name}}",
  "{{grade}}",
] as const;

export const BASE_DESIGN: CertificateDesign = {
  orientation: "LANDSCAPE",
  fontFamily: "SERIF",
  palette: {
    background: "#ffffff",
    ink: "#1a1a1a",
    accent: "#2563eb",
    muted: "#6b7280",
  },
  border: { style: "CLASSIC_DOUBLE", colour: "#2563eb", width: 3 },
  institution: {
    name: "groEdu",
    department: "",
    crest: "NONE",
    crestUrl: "",
  },
  preTitle: "Certificate of Completion",
  recipientLabel: "This is to certify that",
  bodyText:
    "has successfully completed the course {{course_title}} on {{completion_date}}.",
  seal: { style: "NONE", label: "", sublabel: "" },
  signatories: [{ name: "", title: "", signatureUrl: "" }],
  showCertificateId: true,
  showQrCode: true,
  showIssueDate: true,
  verificationLine: "Verify this certificate at {{verify_url}}",
  backgroundUrl: "",
  watermarkText: "",
};

export function mergeDesign(
  partial: Partial<CertificateDesign> | null | undefined,
): CertificateDesign {
  if (!partial) return { ...BASE_DESIGN };
  return {
    ...BASE_DESIGN,
    ...partial,
    palette: { ...BASE_DESIGN.palette, ...(partial.palette ?? {}) },
    border: { ...BASE_DESIGN.border, ...(partial.border ?? {}) },
    institution: {
      ...BASE_DESIGN.institution,
      ...(partial.institution ?? {}),
    },
    seal: { ...BASE_DESIGN.seal, ...(partial.seal ?? {}) },
    signatories:
      partial.signatories && partial.signatories.length > 0
        ? partial.signatories.slice(0, 3)
        : BASE_DESIGN.signatories,
  };
}

export function fillPlaceholders(
  text: string,
  values: Record<string, string>,
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match,
  );
}
