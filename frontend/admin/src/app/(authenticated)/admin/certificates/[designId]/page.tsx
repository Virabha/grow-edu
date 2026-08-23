"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, Plus, RotateCcw, Trash2 } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { CertificatePreview } from "@/features/certificates/components/certificate-preview";
import {
  useCertificateTemplate,
  useUpdateCertificateTemplate,
} from "@/features/certificates/hooks/use-certificates";
import {
  BORDER_OPTIONS,
  CREST_OPTIONS,
  PLACEHOLDER_HINTS,
  SEAL_OPTIONS,
  type CertificateDesign,
  type Signatory,
} from "@/features/certificates/types";

function ColourField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000"}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-11 cursor-pointer rounded-md border border-input bg-transparent p-1"
        />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono text-xs"
          aria-label={`${label} hex value`}
        />
      </div>
    </div>
  );
}

export default function CertificateTemplateEditorPage({
  params,
}: {
  params: Promise<{ designId: string }>;
}) {
  const { designId } = use(params);
  const { data: template, isLoading } = useCertificateTemplate(designId);
  const save = useUpdateCertificateTemplate();

  const [name, setName] = useState("");
  const [draft, setDraft] = useState<CertificateDesign | null>(null);

  useEffect(() => {
    if (template) {
      setName(template.name);
      setDraft(template.design);
    }
  }, [template]);

  if (isLoading || !template || !draft) {
    return (
      <PageLayout subtitle="Learning" header="Certificate">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,380px)_1fr]">
          <Skeleton className="h-[560px] rounded-xl" />
          <Skeleton className="h-[560px] rounded-xl" />
        </div>
      </PageLayout>
    );
  }

  const dirty =
    name !== template.name ||
    JSON.stringify(draft) !== JSON.stringify(template.design);

  function set<K extends keyof CertificateDesign>(
    key: K,
    value: CertificateDesign[K],
  ) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  function setNested<
    K extends "palette" | "border" | "institution" | "seal",
    F extends keyof CertificateDesign[K],
  >(key: K, field: F, value: CertificateDesign[K][F]) {
    setDraft((current) =>
      current
        ? { ...current, [key]: { ...current[key], [field]: value } }
        : current,
    );
  }

  function setSignatory(index: number, patch: Partial<Signatory>) {
    setDraft((current) => {
      if (!current) return current;
      const next = [...current.signatories];
      const existing = next[index] ?? { name: "", title: "", signatureUrl: "" };
      next[index] = { ...existing, ...patch };
      return { ...current, signatories: next };
    });
  }

  function addSignatory() {
    setDraft((current) =>
      current && current.signatories.length < 3
        ? {
            ...current,
            signatories: [
              ...current.signatories,
              { name: "", title: "", signatureUrl: "" },
            ],
          }
        : current,
    );
  }

  function removeSignatory(index: number) {
    setDraft((current) =>
      current && current.signatories.length > 1
        ? {
            ...current,
            signatories: current.signatories.filter((_, i) => i !== index),
          }
        : current,
    );
  }

  return (
    <PageLayout
      subtitle="Learning"
      header={template.name}
      description="Everything you change shows in the preview straight away. Save when it looks right."
      actions={
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/certificates">
              <ArrowLeft className="mr-1.5 size-3.5" />
              Templates
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!dirty || save.isPending}
            onClick={() => {
              setName(template.name);
              setDraft(template.design);
            }}
          >
            <RotateCcw className="mr-1.5 size-3.5" />
            Discard
          </Button>
          <Button
            size="sm"
            disabled={!dirty || save.isPending || !name.trim()}
            onClick={() =>
              save.mutate({
                designId,
                body: { name: name.trim(), design: draft },
              })
            }
          >
            {save.isPending ? "Saving…" : "Save template"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,400px)_1fr]">
        <Card className="xl:max-h-[calc(100vh-190px)] xl:overflow-y-auto">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Design</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="layout">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="layout" className="text-xs">
                  Layout
                </TabsTrigger>
                <TabsTrigger value="text" className="text-xs">
                  Text
                </TabsTrigger>
                <TabsTrigger value="marks" className="text-xs">
                  Marks
                </TabsTrigger>
                <TabsTrigger value="footer" className="text-xs">
                  Footer
                </TabsTrigger>
              </TabsList>

              <TabsContent value="layout" className="space-y-4 pt-4">
                <div className="space-y-1.5">
                  <Label>Template name</Label>
                  <Input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Orientation</Label>
                    <Select
                      value={draft.orientation}
                      onValueChange={(v) =>
                        set("orientation", v as CertificateDesign["orientation"])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LANDSCAPE">Landscape</SelectItem>
                        <SelectItem value="PORTRAIT">Portrait</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Typeface</Label>
                    <Select
                      value={draft.fontFamily}
                      onValueChange={(v) =>
                        set("fontFamily", v as CertificateDesign["fontFamily"])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SERIF">Serif (classic)</SelectItem>
                        <SelectItem value="SANS">Sans (modern)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator />

                <div className="grid gap-3 sm:grid-cols-2">
                  <ColourField
                    id="c-bg"
                    label="Background"
                    value={draft.palette.background}
                    onChange={(v) => setNested("palette", "background", v)}
                  />
                  <ColourField
                    id="c-ink"
                    label="Text"
                    value={draft.palette.ink}
                    onChange={(v) => setNested("palette", "ink", v)}
                  />
                  <ColourField
                    id="c-accent"
                    label="Accent"
                    value={draft.palette.accent}
                    onChange={(v) => setNested("palette", "accent", v)}
                  />
                  <ColourField
                    id="c-muted"
                    label="Secondary text"
                    value={draft.palette.muted}
                    onChange={(v) => setNested("palette", "muted", v)}
                  />
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <Label>Border</Label>
                  <Select
                    value={draft.border.style}
                    onValueChange={(v) =>
                      setNested(
                        "border",
                        "style",
                        v as CertificateDesign["border"]["style"],
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BORDER_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <ColourField
                    id="c-border"
                    label="Border colour"
                    value={draft.border.colour}
                    onChange={(v) => setNested("border", "colour", v)}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="border-width">
                      Border weight ({draft.border.width})
                    </Label>
                    <Input
                      id="border-width"
                      type="range"
                      min={0}
                      max={8}
                      step={1}
                      value={draft.border.width}
                      onChange={(event) =>
                        setNested("border", "width", Number(event.target.value))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="watermark">Watermark text</Label>
                  <Input
                    id="watermark"
                    value={draft.watermarkText}
                    placeholder="Leave empty for none"
                    onChange={(event) => set("watermarkText", event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bg-url">Background image URL</Label>
                  <Input
                    id="bg-url"
                    value={draft.backgroundUrl}
                    placeholder="https://…"
                    onChange={(event) => set("backgroundUrl", event.target.value)}
                  />
                </div>
              </TabsContent>

              <TabsContent value="text" className="space-y-4 pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="inst-name">Institution</Label>
                    <Input
                      id="inst-name"
                      value={draft.institution.name}
                      onChange={(event) =>
                        setNested("institution", "name", event.target.value)
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inst-dept">Department</Label>
                    <Input
                      id="inst-dept"
                      value={draft.institution.department}
                      onChange={(event) =>
                        setNested("institution", "department", event.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pre-title">Heading</Label>
                  <Input
                    id="pre-title"
                    value={draft.preTitle}
                    onChange={(event) => set("preTitle", event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="recipient">Line above the name</Label>
                  <Input
                    id="recipient"
                    value={draft.recipientLabel}
                    onChange={(event) =>
                      set("recipientLabel", event.target.value)
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="body">Body</Label>
                  <Textarea
                    id="body"
                    rows={5}
                    value={draft.bodyText}
                    onChange={(event) => set("bodyText", event.target.value)}
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {PLACEHOLDER_HINTS.map((hint) => (
                      <button
                        key={hint}
                        type="button"
                        onClick={() => set("bodyText", `${draft.bodyText} ${hint}`)}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-muted-foreground/20 hover:text-foreground"
                      >
                        {hint}
                      </button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="marks" className="space-y-4 pt-4">
                <div className="space-y-1.5">
                  <Label>Crest above the institution</Label>
                  <Select
                    value={draft.institution.crest}
                    onValueChange={(v) =>
                      setNested(
                        "institution",
                        "crest",
                        v as CertificateDesign["institution"]["crest"],
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CREST_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <Label>Seal</Label>
                  <Select
                    value={draft.seal.style}
                    onValueChange={(v) =>
                      setNested(
                        "seal",
                        "style",
                        v as CertificateDesign["seal"]["style"],
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEAL_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {draft.seal.style !== "NONE" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="seal-label">Seal text</Label>
                      <Input
                        id="seal-label"
                        value={draft.seal.label}
                        onChange={(event) =>
                          setNested("seal", "label", event.target.value)
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="seal-sub">Seal sub-text</Label>
                      <Input
                        id="seal-sub"
                        value={draft.seal.sublabel}
                        onChange={(event) =>
                          setNested("seal", "sublabel", event.target.value)
                        }
                      />
                    </div>
                  </div>
                )}

                <Separator />

                <div className="flex items-center justify-between">
                  <Label>Signatories</Label>
                  {draft.signatories.length < 3 && (
                    <Button variant="ghost" size="sm" onClick={addSignatory}>
                      <Plus className="mr-1 size-3.5" />
                      Add
                    </Button>
                  )}
                </div>

                {draft.signatories.map((signatory, index) => (
                  <div
                    key={index}
                    className="space-y-2 rounded-lg border border-border p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Signatory {index + 1}
                      </span>
                      {draft.signatories.length > 1 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={`Remove signatory ${index + 1}`}
                          onClick={() => removeSignatory(index)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      )}
                    </div>
                    <Input
                      placeholder="Name"
                      value={signatory.name}
                      onChange={(event) =>
                        setSignatory(index, { name: event.target.value })
                      }
                    />
                    <Input
                      placeholder="Title"
                      value={signatory.title}
                      onChange={(event) =>
                        setSignatory(index, { title: event.target.value })
                      }
                    />
                    <Input
                      placeholder="Signature image URL"
                      value={signatory.signatureUrl}
                      onChange={(event) =>
                        setSignatory(index, { signatureUrl: event.target.value })
                      }
                    />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="footer" className="space-y-4 pt-4">
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                  <div>
                    <Label htmlFor="show-qr" className="text-sm">
                      Verification QR code
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Links to a public page confirming the certificate is real.
                    </p>
                  </div>
                  <Switch
                    id="show-qr"
                    checked={draft.showQrCode}
                    onCheckedChange={(v) => set("showQrCode", v)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                  <Label htmlFor="show-id" className="text-sm">
                    Print the certificate number
                  </Label>
                  <Switch
                    id="show-id"
                    checked={draft.showCertificateId}
                    onCheckedChange={(v) => set("showCertificateId", v)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
                  <Label htmlFor="show-date" className="text-sm">
                    Print the issue date
                  </Label>
                  <Switch
                    id="show-date"
                    checked={draft.showIssueDate}
                    onCheckedChange={(v) => set("showIssueDate", v)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="verify-line">Verification line</Label>
                  <Input
                    id="verify-line"
                    value={draft.verificationLine}
                    onChange={(event) =>
                      set("verificationLine", event.target.value)
                    }
                  />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="xl:sticky xl:top-4 xl:self-start">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-lg border border-border shadow-sm">
              <CertificatePreview design={draft} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Sample data is shown. The real certificate substitutes the
              learner, course, date and certificate number when it is issued.
            </p>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  );
}
