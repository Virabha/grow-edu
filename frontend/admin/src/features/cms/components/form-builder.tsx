"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, GripVertical, ChevronDown, ChevronRight, X } from "lucide-react";
import type { FormSchema, FormSection, FormField, FormFieldType, FormFieldOption } from "../types";

const FIELD_TYPES: { value: FormFieldType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Dropdown" },
  { value: "textarea", label: "Textarea" },
  { value: "radio", label: "Radio" },
  { value: "checkbox", label: "Checkbox" },
];

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function createEmptyField(): FormField {
  return {
    id: generateId(),
    name: "",
    label: "",
    type: "text",
    required: false,
    width: "full",
  };
}

function createEmptySection(): FormSection {
  return {
    id: generateId(),
    title: "New Section",
    fields: [createEmptyField()],
  };
}

function createDefaultSchema(): FormSchema {
  return {
    title: "Application Form",
    sections: [createEmptySection()],
  };
}

interface FormBuilderProps {
  value: FormSchema | null;
  onChange: (schema: FormSchema | null) => void;
}

export function FormBuilder({ value, onChange }: FormBuilderProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());

  const isEnabled = value !== null;

  function toggleEnable() {
    if (isEnabled) {
      onChange(null);
    } else {
      const schema = createDefaultSchema();
      onChange(schema);
      const firstSection = schema.sections[0];
      setExpandedSections(new Set(firstSection ? [firstSection.id] : []));
    }
  }

  function updateSchema(updater: (schema: FormSchema) => FormSchema) {
    if (!value) return;
    onChange(updater(value));
  }

  function toggleSection(sectionId: string) {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  }

  function toggleField(fieldId: string) {
    setExpandedFields((prev) => {
      const next = new Set(prev);
      if (next.has(fieldId)) next.delete(fieldId);
      else next.add(fieldId);
      return next;
    });
  }

  function addSection() {
    const section = createEmptySection();
    updateSchema((s) => ({ ...s, sections: [...s.sections, section] }));
    setExpandedSections((prev) => new Set([...prev, section.id]));
  }

  function removeSection(sectionId: string) {
    updateSchema((s) => ({ ...s, sections: s.sections.filter((sec) => sec.id !== sectionId) }));
  }

  function updateSection(sectionId: string, updates: Partial<FormSection>) {
    updateSchema((s) => ({
      ...s,
      sections: s.sections.map((sec) => (sec.id === sectionId ? { ...sec, ...updates } : sec)),
    }));
  }

  function addField(sectionId: string) {
    const field = createEmptyField();
    updateSchema((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, fields: [...sec.fields, field] } : sec
      ),
    }));
    setExpandedFields((prev) => new Set([...prev, field.id]));
  }

  function removeField(sectionId: string, fieldId: string) {
    updateSchema((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId ? { ...sec, fields: sec.fields.filter((f) => f.id !== fieldId) } : sec
      ),
    }));
  }

  function updateField(sectionId: string, fieldId: string, updates: Partial<FormField>) {
    updateSchema((s) => ({
      ...s,
      sections: s.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, fields: sec.fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)) }
          : sec
      ),
    }));
  }

  function updateFieldOptions(sectionId: string, fieldId: string, options: FormFieldOption[]) {
    updateField(sectionId, fieldId, { options });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Custom application form</span>
        <div className="flex items-center gap-2">
          {isEnabled && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9"
              onClick={addSection}
              aria-label="Add section"
            >
              <Plus className="size-3.5" />
            </Button>
          )}
          <Switch checked={isEnabled} onCheckedChange={toggleEnable} />
        </div>
      </div>

      {isEnabled && value && (
        <div className="space-y-3">
          <Input
            value={value.title}
            onChange={(e) => updateSchema((s) => ({ ...s, title: e.target.value }))}
            placeholder="Form title"
            className="h-9 text-sm"
          />
          <Input
            value={value.description ?? ""}
            onChange={(e) =>
              updateSchema((s) => ({
                ...s,
                description: e.target.value || undefined,
              }))
            }
            placeholder="Form description (optional)"
            className="h-9 text-sm"
          />

          {value.sections.map((section) => (
            <Card key={section.id} className="rounded-2xl border-dashed border-border bg-card">
              <CardHeader className="cursor-pointer px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => toggleSection(section.id)}
                  >
                    {expandedSections.has(section.id) ? (
                      <ChevronDown className="size-4 shrink-0" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0" />
                    )}
                    <CardTitle className="truncate text-sm">
                      {section.title || "Untitled section"}
                    </CardTitle>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      ({section.fields.length} fields)
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={(e) => {
                        e.stopPropagation();
                        addField(section.id);
                      }}
                      aria-label="Add field"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSection(section.id);
                      }}
                      aria-label="Remove section"
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {expandedSections.has(section.id) && (
                <CardContent className="space-y-3 px-3 pb-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Section title</Label>
                      <Input
                        value={section.title}
                        onChange={(e) =>
                          updateSection(section.id, { title: e.target.value })
                        }
                        className="h-9 text-sm"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Description</Label>
                      <Input
                        value={section.description ?? ""}
                        onChange={(e) =>
                          updateSection(section.id, {
                            description: e.target.value || undefined,
                          })
                        }
                        className="h-9 text-sm"
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {section.fields.map((field) => (
                      <FieldEditor
                        key={field.id}
                        field={field}
                        isExpanded={expandedFields.has(field.id)}
                        onToggle={() => toggleField(field.id)}
                        onUpdate={(updates) =>
                          updateField(section.id, field.id, updates)
                        }
                        onUpdateOptions={(opts) =>
                          updateFieldOptions(section.id, field.id, opts)
                        }
                        onRemove={() => removeField(section.id, field.id)}
                      />
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function FieldEditor({
  field,
  isExpanded,
  onToggle,
  onUpdate,
  onUpdateOptions,
  onRemove,
}: {
  field: FormField;
  isExpanded: boolean;
  onToggle: () => void;
  onUpdate: (updates: Partial<FormField>) => void;
  onUpdateOptions: (options: FormFieldOption[]) => void;
  onRemove: () => void;
}) {
  const needsOptions = field.type === "select" || field.type === "radio";

  return (
    <div className="space-y-2 rounded-lg border border-border bg-background p-2">
      <div className="flex cursor-pointer items-center gap-2" onClick={onToggle}>
        <GripVertical className="size-3.5 shrink-0 text-muted-foreground" />
        {isExpanded ? (
          <ChevronDown className="size-3.5 shrink-0" />
        ) : (
          <ChevronRight className="size-3.5 shrink-0" />
        )}
        <span className="flex-1 truncate text-xs font-medium">
          {field.label || "Untitled field"}
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {field.type}
        </span>
        {field.required && <span className="text-[10px] text-red-500">*</span>}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          <X className="size-3 text-destructive" />
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-2 pl-6">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Label</Label>
              <Input
                value={field.label}
                onChange={(e) => {
                  const label = e.target.value;
                  const name = label
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "_")
                    .replace(/^_|_$/g, "");
                  onUpdate({ label, name });
                }}
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Field name</Label>
              <Input
                value={field.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                className="h-9 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Type</Label>
              <Select
                value={field.type}
                onValueChange={(v) => onUpdate({ type: v as FormFieldType })}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Width</Label>
              <Select
                value={field.width ?? "full"}
                onValueChange={(v) =>
                  onUpdate({ width: v as "full" | "half" })
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full">Full</SelectItem>
                  <SelectItem value="half">Half</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2 pb-0.5">
              <Switch
                checked={field.required}
                onCheckedChange={(v) => onUpdate({ required: v })}
              />
              <Label className="text-xs">Required</Label>
            </div>
          </div>
          <div>
            <Label className="text-xs">Placeholder</Label>
            <Input
              value={field.placeholder ?? ""}
              onChange={(e) =>
                onUpdate({ placeholder: e.target.value || undefined })
              }
              className="h-9 text-xs"
            />
          </div>

          {needsOptions && (
            <OptionsEditor
              options={field.options ?? []}
              onChange={onUpdateOptions}
            />
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Min length</Label>
              <Input
                type="number"
                value={field.validation?.minLength ?? ""}
                onChange={(e) =>
                  onUpdate({
                    validation: {
                      ...field.validation,
                      minLength: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    },
                  })
                }
                className="h-9 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Max length</Label>
              <Input
                type="number"
                value={field.validation?.maxLength ?? ""}
                onChange={(e) =>
                  onUpdate({
                    validation: {
                      ...field.validation,
                      maxLength: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    },
                  })
                }
                className="h-9 text-xs"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OptionsEditor({ options, onChange }: { options: FormFieldOption[]; onChange: (opts: FormFieldOption[]) => void }) {
  function addOption() {
    onChange([...options, { label: "", value: "" }]);
  }

  function removeOption(idx: number) {
    onChange(options.filter((_, i) => i !== idx));
  }

  function updateOption(idx: number, updates: Partial<FormFieldOption>) {
    onChange(options.map((opt, i) => (i === idx ? { ...opt, ...updates } : opt)));
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs">Options</Label>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={addOption}
          aria-label="Add option"
        >
          <Plus className="size-3" />
        </Button>
      </div>
      {options.map((opt, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <Input
            value={opt.label}
            onChange={(e) => {
              const label = e.target.value;
              const value = label
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_|_$/g, "");
              updateOption(idx, { label, value });
            }}
            placeholder="Option label"
            className="h-9 flex-1 text-xs"
          />
          <Input
            value={opt.value}
            onChange={(e) => updateOption(idx, { value: e.target.value })}
            placeholder="Value"
            className="h-9 w-24 text-xs"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0"
            onClick={() => removeOption(idx)}
          >
            <X className="size-3 text-destructive" />
          </Button>
        </div>
      ))}
    </div>
  );
}
