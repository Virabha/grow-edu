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

export interface CertificateTemplate {
  designId: string;
  name: string;
  description: string;
  presetKey: string | null;
  design: CertificateDesign;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CertificatePreset {
  key: string;
  name: string;
  category: "University" | "Professional" | "Modern" | "Playful" | "Formal";
  blurb: string;
  design: CertificateDesign;
}

export const BORDER_OPTIONS: { value: BorderStyle; label: string }[] = [
  { value: "NONE", label: "None" },
  { value: "THIN_RULE", label: "Thin rule" },
  { value: "CLASSIC_DOUBLE", label: "Classic double" },
  { value: "ORNATE_FRAME", label: "Ornate frame" },
  { value: "CORNER_RULES", label: "Corner rules" },
  { value: "RIBBON_HEADER", label: "Ribbon header" },
  { value: "GUILLOCHE", label: "Guilloché" },
  { value: "DECO_STEP", label: "Art deco steps" },
];

export const SEAL_OPTIONS: { value: SealStyle; label: string }[] = [
  { value: "NONE", label: "No seal" },
  { value: "GOLD_FOIL", label: "Gold foil" },
  { value: "EMBOSSED_RING", label: "Embossed ring" },
  { value: "WAX_STAMP", label: "Wax stamp" },
  { value: "CREST_SHIELD", label: "Crest shield" },
  { value: "STARBURST", label: "Starburst" },
];

export const CREST_OPTIONS: { value: CrestStyle; label: string }[] = [
  { value: "NONE", label: "No crest" },
  { value: "SHIELD", label: "Shield" },
  { value: "LAUREL", label: "Laurel wreath" },
  { value: "COLUMN", label: "Column" },
  { value: "OPEN_BOOK", label: "Open book" },
  { value: "TORCH", label: "Torch" },
  { value: "MONOGRAM", label: "Monogram" },
];

export const PLACEHOLDER_HINTS = [
  "{{learner_name}}",
  "{{course_title}}",
  "{{completion_date}}",
  "{{certificate_id}}",
  "{{institution_name}}",
  "{{grade}}",
];

export const SAMPLE_VALUES: Record<string, string> = {
  learner_name: "Ananya Rao",
  course_title: "UPSC Prelims: Complete General Studies",
  completion_date: "14 August 2026",
  certificate_id: "GRO-A1B2C3-D4E5F6-2026",
  institution_name: "groEdu",
  grade: "87%",
  verify_url: "grotutor.com/verify/abc123",
};

export function fillPlaceholders(
  text: string,
  values: Record<string, string> = SAMPLE_VALUES,
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : value;
  });
}
