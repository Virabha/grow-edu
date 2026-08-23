import { BASE_DESIGN, fillPlaceholders, mergeDesign } from "./design";
import { CERTIFICATE_PRESETS, presetByKey } from "./presets";
import {
  CertificateData,
  renderCertificatePdf,
} from "./certificate-pdf.renderer";

const DATA: CertificateData = {
  learnerName: "Ananya Rao",
  courseTitle: "UPSC Prelims: Complete General Studies",
  completionDate: "14 August 2026",
  certificateId: "GRO-A1B2C3-D4E5F6-2026",
  grade: "87%",
  verifyUrl: "https://grotutor.com/verify/abc123",
};

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

describe("certificate design spec", () => {
  it("fills every placeholder it knows and leaves unknown ones alone", () => {
    const filled = fillPlaceholders(
      "{{learner_name}} finished {{course_title}} — {{nope}}",
      { learner_name: "Ada", course_title: "Maths" },
    );
    expect(filled).toBe("Ada finished Maths — {{nope}}");
  });

  it("merges a partial design onto the base without losing nested keys", () => {
    const merged = mergeDesign({ palette: { accent: "#ff0000" } as never });
    expect(merged.palette.accent).toBe("#ff0000");
    expect(merged.palette.background).toBe(BASE_DESIGN.palette.background);
    expect(merged.border.style).toBe(BASE_DESIGN.border.style);
  });

  it("never lets a design carry more than three signatories", () => {
    const merged = mergeDesign({
      signatories: Array.from({ length: 6 }, (_, i) => ({
        name: `Name ${i}`,
        title: "Title",
        signatureUrl: "",
      })),
    });
    expect(merged.signatories).toHaveLength(3);
  });

  it("falls back to the base design when given nothing", () => {
    expect(mergeDesign(null)).toEqual(BASE_DESIGN);
  });
});

describe("the preset gallery", () => {
  it("ships a usable number of templates", () => {
    expect(CERTIFICATE_PRESETS.length).toBeGreaterThanOrEqual(12);
  });

  it("gives every preset a unique key and name", () => {
    const keys = CERTIFICATE_PRESETS.map((p) => p.key);
    const names = CERTIFICATE_PRESETS.map((p) => p.name);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it("covers the university category the platform asked for", () => {
    const university = CERTIFICATE_PRESETS.filter(
      (p) => p.category === "University",
    );
    expect(university.length).toBeGreaterThanOrEqual(4);
  });

  it("uses valid colours everywhere", () => {
    for (const entry of CERTIFICATE_PRESETS) {
      const { palette, border } = entry.design;
      for (const [key, colour] of Object.entries(palette)) {
        expect(`${entry.key}.${key}=${colour}`).toMatch(
          new RegExp(`^${entry.key}\\.${key}=#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$`),
        );
      }
      expect(border.colour).toMatch(HEX);
    }
  });

  it("resolves a preset by key and rejects an unknown one", () => {
    expect(presetByKey("ivy-collegiate")).toBeDefined();
    expect(presetByKey("not-a-preset")).toBeUndefined();
  });
});

describe("rendering a certificate to PDF", () => {
  it("renders the base design to a real PDF", async () => {
    const pdf = await renderCertificatePdf(mergeDesign(null), DATA);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(1000);
  }, 30000);

  it.each(CERTIFICATE_PRESETS.map((p) => [p.key, p] as const))(
    "renders the %s preset",
    async (_key, entry) => {
      const pdf = await renderCertificatePdf(entry.design, DATA);
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(1000);
    },
    30000,
  );

  it("renders a portrait design", async () => {
    const pdf = await renderCertificatePdf(
      mergeDesign({ orientation: "PORTRAIT" }),
      DATA,
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30000);

  it("renders with the QR code switched off", async () => {
    const pdf = await renderCertificatePdf(
      mergeDesign({ showQrCode: false }),
      DATA,
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30000);

  it("renders with three signatories", async () => {
    const pdf = await renderCertificatePdf(
      mergeDesign({
        signatories: [
          { name: "A Rao", title: "Dean", signatureUrl: "" },
          { name: "B Iyer", title: "Registrar", signatureUrl: "" },
          { name: "C Khan", title: "President", signatureUrl: "" },
        ],
      }),
      DATA,
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30000);

  it("survives empty text fields without throwing", async () => {
    const pdf = await renderCertificatePdf(
      mergeDesign({
        preTitle: "",
        recipientLabel: "",
        bodyText: "",
        verificationLine: "",
        watermarkText: "",
        institution: { name: "", department: "", crest: "NONE", crestUrl: "" },
        signatories: [{ name: "", title: "", signatureUrl: "" }],
      }),
      DATA,
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30000);

  it("renders every border style", async () => {
    const styles = [
      "NONE",
      "THIN_RULE",
      "CLASSIC_DOUBLE",
      "ORNATE_FRAME",
      "CORNER_RULES",
      "RIBBON_HEADER",
      "GUILLOCHE",
      "DECO_STEP",
    ] as const;
    for (const style of styles) {
      const pdf = await renderCertificatePdf(
        mergeDesign({ border: { style, colour: "#2563eb", width: 3 } }),
        DATA,
      );
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    }
  }, 60000);

  it("renders every seal and crest style", async () => {
    const seals = [
      "NONE",
      "GOLD_FOIL",
      "EMBOSSED_RING",
      "WAX_STAMP",
      "CREST_SHIELD",
      "STARBURST",
    ] as const;
    const crests = [
      "NONE",
      "SHIELD",
      "LAUREL",
      "COLUMN",
      "OPEN_BOOK",
      "TORCH",
      "MONOGRAM",
    ] as const;

    for (const style of seals) {
      const pdf = await renderCertificatePdf(
        mergeDesign({ seal: { style, label: "SEAL", sublabel: "2026" } }),
        DATA,
      );
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    }
    for (const crest of crests) {
      const pdf = await renderCertificatePdf(
        mergeDesign({
          institution: {
            name: "groEdu",
            department: "Faculty",
            crest,
            crestUrl: "",
          },
        }),
        DATA,
      );
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    }
  }, 90000);
});
