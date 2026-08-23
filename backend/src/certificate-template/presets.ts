import { CertificateDesign, mergeDesign } from "./design";

export interface CertificatePreset {
  key: string;
  name: string;
  category: "University" | "Professional" | "Modern" | "Playful" | "Formal";
  blurb: string;
  design: CertificateDesign;
}

const preset = (
  key: string,
  name: string,
  category: CertificatePreset["category"],
  blurb: string,
  design: Partial<CertificateDesign>,
): CertificatePreset => ({
  key,
  name,
  category,
  blurb,
  design: mergeDesign(design),
});

export const CERTIFICATE_PRESETS: readonly CertificatePreset[] = [
  preset(
    "ivy-collegiate",
    "Ivy Collegiate",
    "University",
    "Crimson and cream with a shield crest — the American Ivy League diploma look.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#fffdf7",
        ink: "#2b2118",
        accent: "#8c1515",
        muted: "#7a6a58",
      },
      border: { style: "CLASSIC_DOUBLE", colour: "#8c1515", width: 4 },
      institution: {
        name: "The University",
        department: "Faculty of Continuing Education",
        crest: "SHIELD",
        crestUrl: "",
      },
      preTitle: "Diploma of Completion",
      recipientLabel: "Be it known that",
      bodyText:
        "having satisfactorily completed the prescribed course of study in {{course_title}}, is hereby admitted to the degree of completion with all the rights and privileges thereunto appertaining. Given on {{completion_date}}.",
      seal: {
        style: "EMBOSSED_RING",
        label: "OFFICIAL SEAL",
        sublabel: "EST. MMXXVI",
      },
      signatories: [
        { name: "", title: "President", signatureUrl: "" },
        { name: "", title: "Dean of the Faculty", signatureUrl: "" },
      ],
    },
  ),

  preset(
    "oxbridge-classic",
    "Oxbridge Classic",
    "University",
    "Deep navy, laurel crest and Latin-style typography for a British collegiate feel.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#fbfaf6",
        ink: "#12233b",
        accent: "#0b3d5c",
        muted: "#5d6b7a",
      },
      border: { style: "ORNATE_FRAME", colour: "#0b3d5c", width: 3 },
      institution: {
        name: "The College",
        department: "Board of Examiners",
        crest: "LAUREL",
        crestUrl: "",
      },
      preTitle: "Certificate of Academic Attainment",
      recipientLabel: "This is to certify that",
      bodyText:
        "has pursued and completed the course of instruction in {{course_title}} to the satisfaction of the Board of Examiners, and is awarded this certificate on {{completion_date}}.",
      seal: {
        style: "CREST_SHIELD",
        label: "SIGILLUM",
        sublabel: "COLLEGII",
      },
      signatories: [
        { name: "", title: "Master of the College", signatureUrl: "" },
        { name: "", title: "Registrar", signatureUrl: "" },
      ],
    },
  ),

  preset(
    "grand-hall",
    "Grand Hall",
    "University",
    "Gold-on-charcoal with a column motif. Reads like a convocation certificate.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#ffffff",
        ink: "#1f1c17",
        accent: "#a9862f",
        muted: "#7d7364",
      },
      border: { style: "GUILLOCHE", colour: "#a9862f", width: 3 },
      institution: {
        name: "The Institute",
        department: "Office of the Registrar",
        crest: "COLUMN",
        crestUrl: "",
      },
      preTitle: "Certificate of Distinction",
      recipientLabel: "It is hereby certified that",
      bodyText:
        "has completed {{course_title}} with the grade of {{grade}}, and is awarded this certificate in recognition of sustained academic achievement on {{completion_date}}.",
      seal: {
        style: "GOLD_FOIL",
        label: "DISTINCTION",
        sublabel: "",
      },
      signatories: [
        { name: "", title: "Director", signatureUrl: "" },
        { name: "", title: "Head of Academics", signatureUrl: "" },
      ],
    },
  ),

  preset(
    "latin-diploma",
    "Latin Diploma",
    "University",
    "Portrait, sepia and open-book crest — the old parchment diploma.",
    {
      orientation: "PORTRAIT",
      fontFamily: "SERIF",
      palette: {
        background: "#fdf8ee",
        ink: "#3a2c1c",
        accent: "#6b4423",
        muted: "#8a7a63",
      },
      border: { style: "ORNATE_FRAME", colour: "#6b4423", width: 3 },
      institution: {
        name: "Academia",
        department: "Schola Studiorum",
        crest: "OPEN_BOOK",
        crestUrl: "",
      },
      preTitle: "Testamur",
      recipientLabel: "Know all persons by these presents that",
      bodyText:
        "has completed the full course of study in {{course_title}} and is therefore granted this testamur under the seal of the academy, on {{completion_date}}.",
      seal: { style: "WAX_STAMP", label: "SIGILLUM", sublabel: "" },
      signatories: [{ name: "", title: "Rector", signatureUrl: "" }],
      watermarkText: "ACADEMIA",
    },
  ),

  preset(
    "torch-honours",
    "Torch of Honours",
    "University",
    "Emerald and gold with a torch crest, for honours and merit awards.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#ffffff",
        ink: "#10241c",
        accent: "#0f5132",
        muted: "#5f7169",
      },
      border: { style: "CLASSIC_DOUBLE", colour: "#0f5132", width: 3 },
      institution: {
        name: "The Academy",
        department: "Honours Committee",
        crest: "TORCH",
        crestUrl: "",
      },
      preTitle: "Certificate of Honours",
      recipientLabel: "Awarded to",
      bodyText:
        "in recognition of outstanding achievement in {{course_title}}, conferred with honours on {{completion_date}}.",
      seal: { style: "STARBURST", label: "HONOURS", sublabel: "MERIT" },
      signatories: [
        { name: "", title: "Chair, Honours Committee", signatureUrl: "" },
      ],
    },
  ),

  preset(
    "corporate-navy",
    "Corporate Navy",
    "Professional",
    "Restrained navy and grey. Fits a corporate training record.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#ffffff",
        ink: "#111827",
        accent: "#1e3a8a",
        muted: "#6b7280",
      },
      border: { style: "CORNER_RULES", colour: "#1e3a8a", width: 2 },
      institution: {
        name: "groEdu",
        department: "Professional Development",
        crest: "MONOGRAM",
        crestUrl: "",
      },
      preTitle: "Certificate of Professional Development",
      recipientLabel: "Presented to",
      bodyText:
        "for the successful completion of {{course_title}} on {{completion_date}}.",
      seal: { style: "EMBOSSED_RING", label: "VERIFIED", sublabel: "" },
      signatories: [
        { name: "", title: "Head of Learning", signatureUrl: "" },
      ],
    },
  ),

  preset(
    "swiss-grid",
    "Swiss Grid",
    "Modern",
    "Typographic, asymmetric, no ornament. Confident and contemporary.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#ffffff",
        ink: "#0a0a0a",
        accent: "#dc2626",
        muted: "#737373",
      },
      border: { style: "THIN_RULE", colour: "#0a0a0a", width: 1 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Certificate",
      recipientLabel: "Awarded to",
      bodyText: "{{course_title}} — completed {{completion_date}}.",
      seal: { style: "NONE", label: "", sublabel: "" },
      signatories: [{ name: "", title: "Programme Lead", signatureUrl: "" }],
    },
  ),

  preset(
    "minimal-slate",
    "Minimal Slate",
    "Modern",
    "Soft slate on off-white, generous space, one accent rule.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#fafafa",
        ink: "#1f2937",
        accent: "#0f766e",
        muted: "#9ca3af",
      },
      border: { style: "NONE", colour: "#0f766e", width: 0 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Certificate of Completion",
      recipientLabel: "This certifies that",
      bodyText:
        "has completed {{course_title}} on {{completion_date}}.",
      seal: { style: "NONE", label: "", sublabel: "" },
      signatories: [{ name: "", title: "Instructor", signatureUrl: "" }],
    },
  ),

  preset(
    "art-deco",
    "Art Deco",
    "Formal",
    "Stepped geometric frame in black and brass. Nineteen-twenties poise.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#fffef9",
        ink: "#14110c",
        accent: "#b08d3f",
        muted: "#7c7364",
      },
      border: { style: "DECO_STEP", colour: "#b08d3f", width: 3 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "MONOGRAM",
        crestUrl: "",
      },
      preTitle: "Certificate of Achievement",
      recipientLabel: "Conferred upon",
      bodyText:
        "for the completion of {{course_title}}, this {{completion_date}}.",
      seal: { style: "GOLD_FOIL", label: "AWARDED", sublabel: "" },
      signatories: [{ name: "", title: "Director", signatureUrl: "" }],
    },
  ),

  preset(
    "guilloche-secure",
    "Guilloché Secure",
    "Formal",
    "Bank-note style line work. Looks hard to forge, which is the point.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#ffffff",
        ink: "#0f172a",
        accent: "#155e75",
        muted: "#64748b",
      },
      border: { style: "GUILLOCHE", colour: "#155e75", width: 2 },
      institution: {
        name: "groEdu",
        department: "Certification Authority",
        crest: "SHIELD",
        crestUrl: "",
      },
      preTitle: "Certified Credential",
      recipientLabel: "Issued to",
      bodyText:
        "who has met every requirement of {{course_title}} as at {{completion_date}}. Certificate number {{certificate_id}}.",
      seal: { style: "EMBOSSED_RING", label: "AUTHENTIC", sublabel: "" },
      signatories: [
        { name: "", title: "Certification Officer", signatureUrl: "" },
      ],
      watermarkText: "AUTHENTIC",
    },
  ),

  preset(
    "royal-ribbon",
    "Royal Ribbon",
    "Formal",
    "Purple ribbon header with a gold seal. Ceremonial without being fussy.",
    {
      fontFamily: "SERIF",
      palette: {
        background: "#ffffff",
        ink: "#1e1b2e",
        accent: "#5b21b6",
        muted: "#6d6a80",
      },
      border: { style: "RIBBON_HEADER", colour: "#5b21b6", width: 3 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "LAUREL",
        crestUrl: "",
      },
      preTitle: "Certificate of Excellence",
      recipientLabel: "Proudly presented to",
      bodyText:
        "for outstanding work in {{course_title}}, awarded {{completion_date}}.",
      seal: { style: "GOLD_FOIL", label: "EXCELLENCE", sublabel: "" },
      signatories: [{ name: "", title: "Principal", signatureUrl: "" }],
    },
  ),

  preset(
    "terminal-dark",
    "Terminal",
    "Modern",
    "Dark background, monospace accents. Built for engineering tracks.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#0b1220",
        ink: "#e5e7eb",
        accent: "#22d3ee",
        muted: "#94a3b8",
      },
      border: { style: "CORNER_RULES", colour: "#22d3ee", width: 2 },
      institution: {
        name: "groEdu",
        department: "School of Engineering",
        crest: "MONOGRAM",
        crestUrl: "",
      },
      preTitle: "Certificate of Completion",
      recipientLabel: "awarded to",
      bodyText:
        "for completing {{course_title}} on {{completion_date}}.",
      seal: { style: "NONE", label: "", sublabel: "" },
      signatories: [{ name: "", title: "Engineering Lead", signatureUrl: "" }],
    },
  ),

  preset(
    "circuit-teal",
    "Circuit",
    "Modern",
    "Teal on white with corner rules. Clean technical certificate.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#ffffff",
        ink: "#0f172a",
        accent: "#0d9488",
        muted: "#64748b",
      },
      border: { style: "CORNER_RULES", colour: "#0d9488", width: 2 },
      institution: {
        name: "groEdu",
        department: "Technology Programmes",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Technical Certification",
      recipientLabel: "This certifies that",
      bodyText:
        "has demonstrated competence in {{course_title}} on {{completion_date}}.",
      seal: { style: "STARBURST", label: "CERTIFIED", sublabel: "" },
      signatories: [{ name: "", title: "Technical Assessor", signatureUrl: "" }],
    },
  ),

  preset(
    "sunrise-achievement",
    "Sunrise Achievement",
    "Playful",
    "Warm amber, friendly and bright. Good for school and youth programmes.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#fffbeb",
        ink: "#78350f",
        accent: "#f59e0b",
        muted: "#a16207",
      },
      border: { style: "RIBBON_HEADER", colour: "#f59e0b", width: 3 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Certificate of Achievement",
      recipientLabel: "Well done to",
      bodyText:
        "for completing {{course_title}} on {{completion_date}}. Keep going!",
      seal: { style: "STARBURST", label: "GREAT WORK", sublabel: "" },
      signatories: [{ name: "", title: "Teacher", signatureUrl: "" }],
    },
  ),

  preset(
    "star-performer",
    "Star Performer",
    "Playful",
    "Bright indigo with a starburst seal, for milestones and streaks.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#ffffff",
        ink: "#1e1b4b",
        accent: "#6366f1",
        muted: "#7c7ba1",
      },
      border: { style: "THIN_RULE", colour: "#6366f1", width: 2 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Star Performer",
      recipientLabel: "Awarded to",
      bodyText:
        "for outstanding effort in {{course_title}} on {{completion_date}}.",
      seal: { style: "STARBURST", label: "STAR", sublabel: "" },
      signatories: [{ name: "", title: "Mentor", signatureUrl: "" }],
    },
  ),

  preset(
    "plain-record",
    "Plain Record",
    "Professional",
    "No ornament at all. For when the certificate is a record, not a trophy.",
    {
      fontFamily: "SANS",
      palette: {
        background: "#ffffff",
        ink: "#111827",
        accent: "#374151",
        muted: "#6b7280",
      },
      border: { style: "NONE", colour: "#374151", width: 0 },
      institution: {
        name: "groEdu",
        department: "",
        crest: "NONE",
        crestUrl: "",
      },
      preTitle: "Record of Completion",
      recipientLabel: "Learner",
      bodyText:
        "completed {{course_title}} on {{completion_date}}. Certificate {{certificate_id}}.",
      seal: { style: "NONE", label: "", sublabel: "" },
      signatories: [{ name: "", title: "Issued by", signatureUrl: "" }],
      showQrCode: true,
      showCertificateId: true,
    },
  ),
];

export function presetByKey(key: string): CertificatePreset | undefined {
  return CERTIFICATE_PRESETS.find((entry) => entry.key === key);
}
